from rest_framework.permissions import BasePermission
from apps.accounts.models import User


class IsOrganizer(BasePermission):
    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated and request.user.role == User.Role.ORGANIZER)


class IsAttendee(BasePermission):
    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated and request.user.role == User.Role.ATTENDEE)


class IsDoorStaff(BasePermission):
    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated and request.user.role == User.Role.DOOR_STAFF)


class IsEventOwner(BasePermission):
    """Object-level check ensuring an organizer can only modify their own events."""

    def has_object_permission(self, request, view, obj) -> bool:
        return obj.organizer_id == request.user.id
