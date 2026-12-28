from django.db.models import Avg, Count
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers as drf_serializers
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from ..orders.views import IsAdminRoleOrStaff
from .models import UserReview
from .serializers import UserReviewSerializer


@extend_schema(tags=["Reviews"])
class UserReviewViewSet(viewsets.ModelViewSet):
    """Public read access for reviews; authenticated users can submit one review."""

    queryset = UserReview.objects.select_related("user", "album", "photo").order_by(
        "-created_at"
    )
    serializer_class = UserReviewSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "summary"]:
            return [AllowAny()]
        if self.action in ["create", "mine"]:
            return [IsAuthenticated()]
        return [IsAdminRoleOrStaff()]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @extend_schema(
        tags=["Reviews"],
        summary="Get review count and average rating",
        responses={
            200: inline_serializer(
                name="ReviewSummaryResponse",
                fields={
                    "count": drf_serializers.IntegerField(),
                    "average_rating": drf_serializers.FloatField(),
                },
            )
        },
    )
    @action(detail=False, methods=["get"], url_path="summary")
    def summary(self, request):
        agg = UserReview.objects.aggregate(
            count=Count("id"),
            average_rating=Avg("rating"),
        )
        avg = agg["average_rating"]
        return Response(
            {
                "count": agg["count"] or 0,
                "average_rating": round(float(avg), 1) if avg is not None else 0.0,
            },
            status=status.HTTP_200_OK,
        )

    @extend_schema(
        tags=["Reviews"],
        summary="Get current authenticated user's review",
        responses={200: UserReviewSerializer},
    )
    @action(detail=False, methods=["get"], url_path="mine")
    def mine(self, request):
        review = (
            UserReview.objects.select_related("user", "album", "photo")
            .filter(user=request.user)
            .first()
        )
        if not review:
            return Response(None, status=status.HTTP_200_OK)
        serializer = self.get_serializer(review)
        return Response(serializer.data, status=status.HTTP_200_OK)
