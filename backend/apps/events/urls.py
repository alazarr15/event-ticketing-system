from rest_framework.routers import DefaultRouter
from apps.events.views import EventViewSet

router = DefaultRouter()
router.register("", EventViewSet, basename="events")

urlpatterns = router.urls
