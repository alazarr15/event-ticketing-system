from django.db.models import Count, Q
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.models import User
from apps.accounts.permissions import IsEventOwner, IsOrganizer
from apps.events.models import Event
from apps.events.serializers import EventSerializer
from apps.orders.models import Ticket


class EventViewSet(viewsets.ModelViewSet):
    """
    - Public/Attendee: list & retrieve PUBLISHED events only.
    - Organizer: create, update, publish, and view stats for their own events.
    """
    serializer_class = EventSerializer

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [permissions.AllowAny()]
        if self.action == "create":
            return [IsOrganizer()]
        return [IsOrganizer(), IsEventOwner()]

    def _base_queryset(self):
        return Event.objects.select_related("organizer").annotate(
            checked_in_count=Count(
                "tickets",
                filter=Q(tickets__status=Ticket.Status.USED),
            )
        )

    def get_queryset(self):
        qs = self._base_queryset()
        user = self.request.user
        if user.is_authenticated and user.role == User.Role.ORGANIZER:
            return qs.filter(Q(status=Event.Status.PUBLISHED) | Q(organizer=user))
        return qs.filter(status=Event.Status.PUBLISHED)

    def perform_create(self, serializer):
        serializer.save(organizer=self.request.user)

    @action(detail=False, methods=["get"], url_path="mine", permission_classes=[IsOrganizer])
    def mine(self, request):
        queryset = self._base_queryset().filter(organizer=request.user)
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
