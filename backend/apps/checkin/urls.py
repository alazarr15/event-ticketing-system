from django.urls import path
from apps.checkin.views import CheckInScanView

urlpatterns = [
    path("scan/", CheckInScanView.as_view(), name="checkin-scan"),
]
