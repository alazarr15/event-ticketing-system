from rest_framework import serializers
from apps.events.models import Event


class EventSerializer(serializers.ModelSerializer):
    tickets_remaining = serializers.IntegerField(read_only=True)
    checked_in_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Event
        fields = (
            "id",
            "title",
            "description",
            "venue",
            "starts_at",
            "price",
            "capacity",
            "tickets_sold",
            "tickets_remaining",
            "checked_in_count",
            "status",
        )
        read_only_fields = ("id", "tickets_sold", "tickets_remaining", "checked_in_count")
