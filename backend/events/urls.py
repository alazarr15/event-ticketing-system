from django.urls import path

from .views import (
    AttendeeOrderListView,
    AttendeeTicketDetailView,
    AttendeeTicketListView,
    CheckInHistoryView,
    CheckInView,
    EventPurchaseView,
    OrganizerEventAttendeesView,
    OrganizerEventCancelView,
    OrganizerEventDetailView,
    OrganizerEventListCreateView,
    OrganizerEventPublishView,
    OrganizerEventUnpublishView,
    OrganizerOverviewView,
    PublicEventDetailView,
    PublicEventListView,
    StaffEventListView,
)

urlpatterns = [
    # Public & Attendee
    path("events/", PublicEventListView.as_view(), name="event-list"),
    path("events/<uuid:pk>/", PublicEventDetailView.as_view(), name="event-detail"),
    path("events/<uuid:pk>/purchase/", EventPurchaseView.as_view(), name="event-purchase"),
    path("orders/", AttendeeOrderListView.as_view(), name="order-list"),
    path("tickets/", AttendeeTicketListView.as_view(), name="ticket-list"),
    path("tickets/<uuid:pk>/", AttendeeTicketDetailView.as_view(), name="ticket-detail"),
    # Organizer
    path("organizer/overview/", OrganizerOverviewView.as_view(), name="organizer-overview"),
    path("organizer/events/", OrganizerEventListCreateView.as_view(), name="organizer-event-list"),
    path("organizer/events/<uuid:pk>/", OrganizerEventDetailView.as_view(), name="organizer-event-detail"),
    path("organizer/events/<uuid:pk>/publish/", OrganizerEventPublishView.as_view(), name="organizer-event-publish"),
    path("organizer/events/<uuid:pk>/unpublish/", OrganizerEventUnpublishView.as_view(), name="organizer-event-unpublish"),
    path("organizer/events/<uuid:pk>/cancel/", OrganizerEventCancelView.as_view(), name="organizer-event-cancel"),
    path("organizer/events/<uuid:pk>/attendees/", OrganizerEventAttendeesView.as_view(), name="organizer-event-attendees"),
    # Door Staff
    path("staff/events/", StaffEventListView.as_view(), name="staff-event-list"),
    path("checkin/", CheckInView.as_view(), name="checkin"),
    path("checkin/history/", CheckInHistoryView.as_view(), name="checkin-history"),
]
