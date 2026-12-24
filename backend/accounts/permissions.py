from rest_framework.permissions import BasePermission

from .models import User


class IsOrganizer(BasePermission):
    message = "Only organizers can perform this action."

    def has_permission(self, request, view) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.ORGANIZER
        )


class IsAttendee(BasePermission):
    message = "Only attendees can perform this action."

    def has_permission(self, request, view) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.ATTENDEE
        )


class IsDoorStaff(BasePermission):
    message = "Only door staff can perform this action."

    def has_permission(self, request, view) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == User.Role.STAFF
        )
