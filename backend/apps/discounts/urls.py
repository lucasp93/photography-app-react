from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import DiscountViewSet

router = DefaultRouter()
router.register(r"discounts", DiscountViewSet, basename="discount")

urlpatterns = [
    path("", include(router.urls)),
]
