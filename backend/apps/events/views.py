from rest_framework import permissions, viewsets
from apps.accounts.permissions import IsEventOwner, IsOrganizer
from apps.events.models import Event
from apps.events.serializers import EventSerializer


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

    def get_queryset(self):
        # TODO: Annotate checked_in_count and scope queryset by role (Rule 3).
        return Event.objects.filter(status=Event.Status.PUBLISHED)

    def perform_create(self, serializer):
        serializer.save(organizer=self.request.user)
