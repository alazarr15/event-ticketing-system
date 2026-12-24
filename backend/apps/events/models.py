import uuid
from django.conf import settings
from django.db import models
from django.db.models import F, Q


class Event(models.Model):
    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        PUBLISHED = "PUBLISHED", "Published"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organizer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="organized_events",
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    venue = models.CharField(max_length=255)
    starts_at = models.DateTimeField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    capacity = models.PositiveIntegerField()
    tickets_sold = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["starts_at"]
        constraints = [
            models.CheckConstraint(condition=Q(capacity__gt=0), name="event_capacity_gt_zero"),
            models.CheckConstraint(condition=Q(price__gte=0), name="event_price_gte_zero"),
            models.CheckConstraint(
                condition=Q(tickets_sold__lte=F("capacity")),
                name="event_tickets_sold_lte_capacity",
            ),
        ]

    @property
    def tickets_remaining(self) -> int:
        return self.capacity - self.tickets_sold

    def __str__(self) -> str:
        return f"{self.title} ({self.tickets_sold}/{self.capacity})"
