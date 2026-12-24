from decimal import Decimal

from rest_framework import serializers

from .models import CheckInAttempt, Event, Order, Ticket


class PublicEventSerializer(serializers.ModelSerializer):
    organizer_name = serializers.CharField(source="organizer.full_name", read_only=True)
    available_quantity = serializers.IntegerField(read_only=True)
    is_sold_out = serializers.BooleanField(read_only=True)

    class Meta:
        model = Event
        fields = (
            "id",
            "title",
            "description",
            "venue",
            "category",
            "starts_at",
            "ends_at",
            "ticket_price",
            "currency",
            "total_quantity",
            "available_quantity",
            "is_sold_out",
            "status",
            "organizer_name",
        )
        read_only_fields = fields


class StaffEventSerializer(serializers.ModelSerializer):
    """Minimal event list for door staff gate selection (no sales/revenue data)."""

    checked_in_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Event
        fields = (
            "id",
            "title",
            "venue",
            "starts_at",
            "ends_at",
            "status",
            "checked_in_count",
        )
        read_only_fields = fields


class OrganizerEventSerializer(serializers.ModelSerializer):
    organizer_name = serializers.CharField(source="organizer.full_name", read_only=True)
    available_quantity = serializers.IntegerField(read_only=True)
    is_sold_out = serializers.BooleanField(read_only=True)
    checked_in_count = serializers.IntegerField(read_only=True, default=0)
    revenue = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True, default=Decimal("0.00"))

    class Meta:
        model = Event
        fields = (
            "id",
            "title",
            "description",
            "venue",
            "category",
            "starts_at",
            "ends_at",
            "ticket_price",
            "currency",
            "total_quantity",
            "sold_quantity",
            "available_quantity",
            "is_sold_out",
            "checked_in_count",
            "revenue",
            "status",
            "organizer_name",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "sold_quantity",
            "available_quantity",
            "is_sold_out",
            "checked_in_count",
            "revenue",
            "status",
            "organizer_name",
            "created_at",
            "updated_at",
        )

    def validate_ticket_price(self, value: Decimal) -> Decimal:
        if value < Decimal("0.00"):
            raise serializers.ValidationError("Ticket price cannot be negative.")
        return value

    def validate_total_quantity(self, value: int) -> int:
        if value < 1:
            raise serializers.ValidationError("Total ticket quantity must be at least 1.")
        if self.instance and value < self.instance.sold_quantity:
            raise serializers.ValidationError(
                f"Cannot reduce capacity below tickets already sold ({self.instance.sold_quantity})."
            )
        return value

    def validate(self, attrs):
        starts_at = attrs.get("starts_at", getattr(self.instance, "starts_at", None))
        ends_at = attrs.get("ends_at", getattr(self.instance, "ends_at", None))
        if starts_at and ends_at and ends_at <= starts_at:
            raise serializers.ValidationError({"ends_at": "End time must be after start time."})
        return attrs


class OrganizerEventCreateSerializer(OrganizerEventSerializer):
    """Allows organizer to optionally publish immediately on creation."""

    publish_now = serializers.BooleanField(write_only=True, required=False, default=False)

    class Meta(OrganizerEventSerializer.Meta):
        fields = OrganizerEventSerializer.Meta.fields + ("publish_now",)

    def create(self, validated_data):
        publish_now = validated_data.pop("publish_now", False)
        status = Event.Status.PUBLISHED if publish_now else Event.Status.DRAFT
        return Event.objects.create(status=status, **validated_data)


class TicketSerializer(serializers.ModelSerializer):
    event_id = serializers.UUIDField(source="event.id", read_only=True)
    event_title = serializers.CharField(source="event.title", read_only=True)
    event_venue = serializers.CharField(source="event.venue", read_only=True)
    event_starts_at = serializers.DateTimeField(source="event.starts_at", read_only=True)
    event_ends_at = serializers.DateTimeField(source="event.ends_at", read_only=True)
    event_status = serializers.CharField(source="event.status", read_only=True)
    event_category = serializers.CharField(source="event.category", read_only=True)
    owner_name = serializers.CharField(source="owner.full_name", read_only=True)
    owner_email = serializers.EmailField(source="owner.email", read_only=True)
    checked_in_by_name = serializers.CharField(
        source="checked_in_by.full_name", read_only=True, allow_null=True
    )

    class Meta:
        model = Ticket
        fields = (
            "id",
            "code",
            "status",
            "event_id",
            "event_title",
            "event_venue",
            "event_starts_at",
            "event_ends_at",
            "event_status",
            "event_category",
            "owner_name",
            "owner_email",
            "checked_in_at",
            "checked_in_by_name",
            "created_at",
        )
        read_only_fields = fields


class OrganizerAttendeeTicketSerializer(serializers.ModelSerializer):
    attendee_name = serializers.CharField(source="owner.full_name", read_only=True)
    attendee_email = serializers.EmailField(source="owner.email", read_only=True)
    payment_reference = serializers.CharField(source="order.payment_reference", read_only=True)
    checked_in_by_name = serializers.CharField(
        source="checked_in_by.full_name", read_only=True, allow_null=True
    )

    class Meta:
        model = Ticket
        fields = (
            "id",
            "code",
            "status",
            "attendee_name",
            "attendee_email",
            "payment_reference",
            "checked_in_at",
            "checked_in_by_name",
            "created_at",
        )
        read_only_fields = fields


class OrderSerializer(serializers.ModelSerializer):
    event_id = serializers.UUIDField(source="event.id", read_only=True)
    event_title = serializers.CharField(source="event.title", read_only=True)
    event_venue = serializers.CharField(source="event.venue", read_only=True)
    event_starts_at = serializers.DateTimeField(source="event.starts_at", read_only=True)
    tickets = TicketSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = (
            "id",
            "event_id",
            "event_title",
            "event_venue",
            "event_starts_at",
            "quantity",
            "unit_price",
            "total_amount",
            "currency",
            "payment_status",
            "payment_reference",
            "failure_reason",
            "tickets",
            "created_at",
        )
        read_only_fields = fields


class PurchaseSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=1, max_value=10, default=1)
    simulate_payment = serializers.ChoiceField(
        choices=("success", "fail", "random"),
        default="success",
    )
    idempotency_key = serializers.CharField(
        max_length=64,
        required=False,
        allow_blank=True,
        allow_null=True,
    )


class CheckInRequestSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=64)
    event_id = serializers.UUIDField(required=False, allow_null=True)


class CheckInAttemptSerializer(serializers.ModelSerializer):
    event_title = serializers.CharField(source="event.title", read_only=True, allow_null=True)
    attendee_name = serializers.CharField(source="ticket.owner.full_name", read_only=True, allow_null=True)
    staff_name = serializers.CharField(source="staff.full_name", read_only=True)

    class Meta:
        model = CheckInAttempt
        fields = (
            "id",
            "submitted_code",
            "result",
            "reason",
            "event_title",
            "attendee_name",
            "staff_name",
            "created_at",
        )
        read_only_fields = fields
