from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import IsAttendee
from apps.orders.models import Ticket
from apps.orders.serializers import PurchaseRequestSerializer, TicketSerializer
from apps.orders.services import InsufficientTicketsError, PaymentFailedError, purchase_tickets


class PurchaseTicketsView(APIView):
    permission_classes = [IsAttendee]

    def post(self, request):
        serializer = PurchaseRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            order = purchase_tickets(attendee=request.user, **serializer.validated_data)
            return Response({"order_id": str(order.id), "status": order.status}, status=status.HTTP_201_CREATED)
        except InsufficientTicketsError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_409_CONFLICT)
        except PaymentFailedError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_402_PAYMENT_REQUIRED)


class MyTicketsListView(generics.ListAPIView):
    permission_classes = [IsAttendee]
    serializer_class = TicketSerializer

    def get_queryset(self):
        return Ticket.objects.filter(attendee=self.request.user).select_related("event")
