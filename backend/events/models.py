import uuid
from decimal import Decimal

from django.conf import settings
from django.db import models
from django.db.models import F, Q


class Event(models.Model):
    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PUBLISHED = "PUBLISHED", "Published"
        CANCELLED = "CANCELLED", "Cancelled"

    class Category(models.TextChoices):
        TECH = "TECH", "Tech"
        MUSIC = "MUSIC", "Music"
        DESIGN = "DESIGN", "Design"
        BUSINESS = "BUSINESS", "Business"
        COMMUNITY = "COMMUNITY", "Community"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organizer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="organized_events",
    )
    title = models.CharField(max_length=180)
    description = models.TextField()
    venue = models.CharField(max_length=200)
    category = models.CharField(
        max_length=20,
        choices=Category.choices,
        default=Category.COMMUNITY,
    )
    starts_at = models.DateTimeField(db_index=True)
    ends_at = models.DateTimeField()
    ticket_price = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    currency = models.CharField(max_length=3, default="ETB")
    total_quantity = models.PositiveIntegerField()
    sold_quantity = models.PositiveIntegerField(default=0)
    status = models.CharField(
        max_length=16,
        choices=Status.choices,
        default=Status.DRAFT,
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["starts_at", "-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(sold_quantity__lte=F("total_quantity")),
                name="event_sold_lte_total",
            ),
            models.CheckConstraint(
                condition=Q(total_quantity__gte=1),
                name="event_total_gte_one",
            ),
            models.CheckConstraint(
                condition=Q(ticket_price__gte=0),
                name="event_price_non_negative",
            ),
        ]

    @property
    def available_quantity(self) -> int:
        return max(0, self.total_quantity - self.sold_quantity)

    @property
    def is_sold_out(self) -> bool:
        return self.sold_quantity >= self.total_quantity

    def __str__(self) -> str:
        return f"{self.title} ({self.status}) [{self.sold_quantity}/{self.total_quantity}]"


class Order(models.Model):
    class PaymentStatus(models.TextChoices):
        PAID = "PAID", "Paid"
        FAILED = "FAILED", "Failed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    event = models.ForeignKey(Event, on_delete=models.PROTECT, related_name="orders")
    attendee = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="orders",
    )
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, default="ETB")
    payment_status = models.CharField(max_length=16, choices=PaymentStatus.choices)
    payment_reference = models.CharField(max_length=40, unique=True)
    idempotency_key = models.CharField(max_length=64, null=True, blank=True)
    failure_reason = models.CharField(max_length=255, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(quantity__gte=1),
                name="order_quantity_gte_one",
            ),
            models.UniqueConstraint(
                fields=["attendee", "idempotency_key"],
                condition=Q(idempotency_key__isnull=False) & ~Q(idempotency_key=""),
                name="unique_order_idempotency_per_attendee",
            ),
        ]

    def __str__(self) -> str:
        return f"Order {self.payment_reference} ({self.payment_status}) x{self.quantity}"


class Ticket(models.Model):
    class Status(models.TextChoices):
        VALID = "VALID", "Valid"
        USED = "USED", "Used"
        REVOKED = "REVOKED", "Revoked"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order = models.ForeignKey(Order, on_delete=models.PROTECT, related_name="tickets")
    event = models.ForeignKey(Event, on_delete=models.PROTECT, related_name="tickets")
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="tickets",
    )
    code = models.CharField(max_length=32, unique=True, db_index=True)
    status = models.CharField(
        max_length=16,
        choices=Status.choices,
        default=Status.VALID,
        db_index=True,
    )
    checked_in_at = models.DateTimeField(null=True, blank=True)
    checked_in_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="check_ins_performed",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=~Q(status="USED") | Q(checked_in_at__isnull=False),
                name="used_ticket_requires_timestamp",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.code} ({self.status})"


class CheckInAttempt(models.Model):
    class Result(models.TextChoices):
        ADMITTED = "ADMITTED", "Admitted"
        ALREADY_USED = "ALREADY_USED", "Already Used"
        NOT_FOUND = "NOT_FOUND", "Not Found"
        WRONG_EVENT = "WRONG_EVENT", "Wrong Event"
        REVOKED = "REVOKED", "Revoked"
        EVENT_CANCELLED = "EVENT_CANCELLED", "Event Cancelled"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    staff = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="check_in_attempts",
    )
    event = models.ForeignKey(
        Event,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="check_in_attempts",
    )
    ticket = models.ForeignKey(
        Ticket,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="check_in_attempts",
    )
    submitted_code = models.CharField(max_length=64)
    result = models.CharField(max_length=24, choices=Result.choices, db_index=True)
    reason = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.submitted_code} -> {self.result}"
