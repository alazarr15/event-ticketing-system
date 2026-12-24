from decimal import Decimal

from django.db import transaction
from django.db.models import Count, Q, Sum
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAttendee, IsDoorStaff, IsOrganizer

from .models import CheckInAttempt, Event, Order, Ticket
from .serializers import (
    CheckInAttemptSerializer,
    CheckInRequestSerializer,
    OrderSerializer,
    OrganizerAttendeeTicketSerializer,
    OrganizerEventCreateSerializer,
    OrganizerEventSerializer,
    PublicEventSerializer,
    PurchaseSerializer,
    StaffEventSerializer,
    TicketSerializer,
)
from .services import TicketingError, check_in_ticket, purchase_tickets


def _annotate_organizer_events(qs):
    return qs.select_related("organizer").annotate(
        checked_in_count=Count("tickets", filter=Q(tickets__status=Ticket.Status.USED), distinct=True),
        revenue=Sum(
            "orders__total_amount",
            filter=Q(orders__payment_status=Order.PaymentStatus.PAID),
            default=Decimal("0.00"),
        ),
    )


# ---------------------------------------------------------------------------
# Public / Attendee Catalog & Purchases
# ---------------------------------------------------------------------------


class PublicEventListView(generics.ListAPIView):
    serializer_class = PublicEventSerializer
    permission_classes = (AllowAny,)

    def get_queryset(self):
        qs = Event.objects.filter(status=Event.Status.PUBLISHED).select_related("organizer")
        search = self.request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(venue__icontains=search)
                | Q(description__icontains=search)
            )
        category = self.request.query_params.get("category", "").strip().upper()
        if category and category != "ALL":
            qs = qs.filter(category=category)
        return qs.order_by("starts_at")


class PublicEventDetailView(generics.RetrieveAPIView):
    serializer_class = PublicEventSerializer
    permission_classes = (AllowAny,)
    queryset = Event.objects.filter(status=Event.Status.PUBLISHED).select_related("organizer")


class EventPurchaseView(APIView):
    permission_classes = (IsAttendee,)

    def post(self, request, pk):
        serializer = PurchaseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            order = purchase_tickets(
                attendee=request.user,
                event_id=pk,
                quantity=serializer.validated_data["quantity"],
                simulate_payment=serializer.validated_data["simulate_payment"],
                idempotency_key=serializer.validated_data.get("idempotency_key"),
            )
        except TicketingError as exc:
            return Response(
                {"detail": exc.message, "code": exc.code},
                status=exc.status_code,
            )

        data = OrderSerializer(order).data
        if order.payment_status == Order.PaymentStatus.FAILED:
            return Response(
                {
                    "detail": order.failure_reason or "Payment failed. No tickets were issued.",
                    "code": "PAYMENT_FAILED",
                    "order": data,
                },
                status=status.HTTP_402_PAYMENT_REQUIRED,
            )
        return Response(data, status=status.HTTP_201_CREATED)


class AttendeeOrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = (IsAttendee,)

    def get_queryset(self):
        return (
            Order.objects.filter(attendee=self.request.user)
            .select_related("event")
            .prefetch_related("tickets__event", "tickets__owner", "tickets__checked_in_by")
        )


class AttendeeTicketListView(generics.ListAPIView):
    serializer_class = TicketSerializer
    permission_classes = (IsAttendee,)

    def get_queryset(self):
        return (
            Ticket.objects.filter(owner=self.request.user)
            .select_related("event", "owner", "checked_in_by")
            .order_by("event__starts_at", "-created_at")
        )


class AttendeeTicketDetailView(generics.RetrieveAPIView):
    serializer_class = TicketSerializer
    permission_classes = (IsAttendee,)

    def get_queryset(self):
        # Strictly scoped so attendees receive 404 for anyone else's ticket
        return Ticket.objects.filter(owner=self.request.user).select_related(
            "event", "owner", "checked_in_by"
        )


# ---------------------------------------------------------------------------
# Organizer Dashboard & Event Management (Strictly Own Events)
# ---------------------------------------------------------------------------


class OrganizerOverviewView(APIView):
    permission_classes = (IsOrganizer,)

    def get(self, request):
        events = Event.objects.filter(organizer=request.user)
        totals = events.aggregate(
            total_events=Count("id"),
            published_events=Count("id", filter=Q(status=Event.Status.PUBLISHED)),
            draft_events=Count("id", filter=Q(status=Event.Status.DRAFT)),
            cancelled_events=Count("id", filter=Q(status=Event.Status.CANCELLED)),
            total_capacity=Sum("total_quantity", default=0),
            total_sold=Sum("sold_quantity", default=0),
        )
        checked_in = Ticket.objects.filter(
            event__organizer=request.user,
            status=Ticket.Status.USED,
        ).count()
        revenue = Order.objects.filter(
            event__organizer=request.user,
            payment_status=Order.PaymentStatus.PAID,
        ).aggregate(total=Sum("total_amount", default=Decimal("0.00")))["total"]

        return Response(
            {
                **totals,
                "total_checked_in": checked_in,
                "total_revenue": f"{revenue:.2f}",
                "currency": "ETB",
            }
        )


class OrganizerEventListCreateView(generics.ListCreateAPIView):
    permission_classes = (IsOrganizer,)

    def get_queryset(self):
        return _annotate_organizer_events(
            Event.objects.filter(organizer=self.request.user)
        ).order_by("-created_at")

    def get_serializer_class(self):
        if self.request.method == "POST":
            return OrganizerEventCreateSerializer
        return OrganizerEventSerializer

    def perform_create(self, serializer):
        serializer.save(organizer=self.request.user)


class OrganizerEventDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = (IsOrganizer,)
    serializer_class = OrganizerEventSerializer

    def get_queryset(self):
        return _annotate_organizer_events(Event.objects.filter(organizer=self.request.user))

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        with transaction.atomic():
            instance = get_object_or_404(
                Event.objects.select_for_update().filter(organizer=request.user),
                pk=kwargs["pk"],
            )
            serializer = self.get_serializer(instance, data=request.data, partial=partial)
            serializer.is_valid(raise_exception=True)
            serializer.save()
        refreshed = _annotate_organizer_events(
            Event.objects.filter(pk=instance.pk, organizer=request.user)
        ).get()
        return Response(self.get_serializer(refreshed).data)

    def destroy(self, request, *args, **kwargs):
        with transaction.atomic():
            instance = get_object_or_404(
                Event.objects.select_for_update().filter(organizer=request.user),
                pk=kwargs["pk"],
            )
            if instance.sold_quantity > 0:
                return Response(
                    {
                        "detail": "Cannot delete an event with sold tickets. Cancel the event instead.",
                        "code": "EVENT_HAS_SALES",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            instance.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class OrganizerEventPublishView(APIView):
    permission_classes = (IsOrganizer,)

    def post(self, request, pk):
        with transaction.atomic():
            event = get_object_or_404(
                Event.objects.select_for_update().filter(organizer=request.user),
                pk=pk,
            )
            if event.status == Event.Status.CANCELLED:
                return Response(
                    {"detail": "Cancelled events cannot be republished."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            event.status = Event.Status.PUBLISHED
            event.save(update_fields=["status", "updated_at"])
        refreshed = _annotate_organizer_events(
            Event.objects.filter(pk=event.pk, organizer=request.user)
        ).get()
        return Response(OrganizerEventSerializer(refreshed).data)


class OrganizerEventUnpublishView(APIView):
    permission_classes = (IsOrganizer,)

    def post(self, request, pk):
        with transaction.atomic():
            event = get_object_or_404(
                Event.objects.select_for_update().filter(organizer=request.user),
                pk=pk,
            )
            if event.sold_quantity > 0:
                return Response(
                    {"detail": "Cannot move an event back to draft after tickets have been sold."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            event.status = Event.Status.DRAFT
            event.save(update_fields=["status", "updated_at"])
        refreshed = _annotate_organizer_events(
            Event.objects.filter(pk=event.pk, organizer=request.user)
        ).get()
        return Response(OrganizerEventSerializer(refreshed).data)


class OrganizerEventCancelView(APIView):
    permission_classes = (IsOrganizer,)

    def post(self, request, pk):
        with transaction.atomic():
            event = get_object_or_404(
                Event.objects.select_for_update().filter(organizer=request.user),
                pk=pk,
            )
            event.status = Event.Status.CANCELLED
            event.save(update_fields=["status", "updated_at"])
            Ticket.objects.filter(event=event, status=Ticket.Status.VALID).update(
                status=Ticket.Status.REVOKED
            )
        refreshed = _annotate_organizer_events(
            Event.objects.filter(pk=event.pk, organizer=request.user)
        ).get()
        return Response(OrganizerEventSerializer(refreshed).data)


class OrganizerEventAttendeesView(generics.ListAPIView):
    permission_classes = (IsOrganizer,)
    serializer_class = OrganizerAttendeeTicketSerializer

    def get_queryset(self):
        event = get_object_or_404(Event, pk=self.kwargs["pk"], organizer=self.request.user)
        return (
            Ticket.objects.filter(event=event)
            .select_related("owner", "order", "checked_in_by")
            .order_by("-created_at")
        )


# ---------------------------------------------------------------------------
# Door Staff Check-In Console
# ---------------------------------------------------------------------------


class StaffEventListView(generics.ListAPIView):
    permission_classes = (IsDoorStaff,)
    serializer_class = StaffEventSerializer

    def get_queryset(self):
        return (
            Event.objects.filter(status=Event.Status.PUBLISHED)
            .annotate(
                checked_in_count=Count("tickets", filter=Q(tickets__status=Ticket.Status.USED))
            )
            .order_by("starts_at")
        )


class CheckInView(APIView):
    permission_classes = (IsDoorStaff,)

    def post(self, request):
        serializer = CheckInRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            outcome = check_in_ticket(
                staff=request.user,
                raw_code=serializer.validated_data["code"],
                expected_event_id=serializer.validated_data.get("event_id"),
            )
        except TicketingError as exc:
            return Response(
                {"admitted": False, "result": exc.code, "message": exc.message},
                status=exc.status_code,
            )

        return Response(
            {
                "admitted": outcome.admitted,
                "result": outcome.result,
                "message": outcome.message,
                "ticket": TicketSerializer(outcome.ticket).data if outcome.ticket else None,
                "attempt_id": str(outcome.attempt.id),
                "checked_at": outcome.attempt.created_at.isoformat(),
            },
            status=outcome.http_status,
        )


class CheckInHistoryView(generics.ListAPIView):
    permission_classes = (IsDoorStaff,)
    serializer_class = CheckInAttemptSerializer

    def get_queryset(self):
        qs = (
            CheckInAttempt.objects.filter(staff=self.request.user)
            .select_related("event", "ticket__owner", "staff")
            .order_by("-created_at")
        )
        event_id = self.request.query_params.get("event_id", "").strip()
        if event_id:
            qs = qs.filter(event_id=event_id)
        return qs[:25]
