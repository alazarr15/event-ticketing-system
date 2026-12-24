from django.contrib import admin

from .models import CheckInAttempt, Event, Order, Ticket


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ("title", "organizer", "status", "ticket_price", "sold_quantity", "total_quantity", "starts_at")
    list_filter = ("status", "category")
    search_fields = ("title", "venue", "organizer__email")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("payment_reference", "event", "attendee", "quantity", "total_amount", "payment_status", "created_at")
    list_filter = ("payment_status",)
    search_fields = ("payment_reference", "attendee__email", "event__title")


@admin.register(Ticket)
class TicketAdmin(admin.ModelAdmin):
    list_display = ("code", "event", "owner", "status", "checked_in_at", "checked_in_by")
    list_filter = ("status",)
    search_fields = ("code", "owner__email", "event__title")


@admin.register(CheckInAttempt)
class CheckInAttemptAdmin(admin.ModelAdmin):
    list_display = ("submitted_code", "result", "staff", "event", "created_at")
    list_filter = ("result",)
    search_fields = ("submitted_code", "reason", "staff__email")
