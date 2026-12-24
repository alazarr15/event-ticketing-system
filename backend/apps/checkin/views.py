from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import IsDoorStaff
from apps.checkin.serializers import CheckInScanSerializer
from apps.checkin.services import validate_and_checkin


class CheckInScanView(APIView):
    permission_classes = [IsDoorStaff]

    def post(self, request):
        serializer = CheckInScanSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = validate_and_checkin(staff_user=request.user, code=serializer.validated_data["code"])
        http_status = status.HTTP_200_OK if result.allowed else status.HTTP_409_CONFLICT
        return Response(
            {
                "allowed": result.allowed,
                "reason": result.reason,
                "ticket_code": result.ticket.code if result.ticket else serializer.validated_data["code"],
            },
            status=http_status,
        )
