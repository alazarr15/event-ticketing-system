from rest_framework import serializers
from apps.orders.models import Ticket


class PurchaseRequestSerializer(serializers.Serializer):
    event_id = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1, max_value=10)
    simulate_payment = serializers.ChoiceField(choices=["succeed", "fail"], default="succeed")


class TicketSerializer(serializers.ModelSerializer):
    event_title = serializers.CharField(source="event.title", read_only=True)

    class Meta:
        model = Ticket
        fields = ("id", "code", "event", "event_title", "status", "checked_in_at", "created_at")
