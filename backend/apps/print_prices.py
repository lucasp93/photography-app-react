from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers as drf_serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

PRINT_PRICES = [
    {"size": "9x13", "price": 10},
    {"size": "10x15", "price": 12},
    {"size": "11x15", "price": 14},
    {"size": "13x13", "price": 16},
    {"size": "13x18", "price": 18},
    {"size": "13x19", "price": 20},
    {"size": "15x20", "price": 22},
    {"size": "A4", "price": 24},
    {"size": "20x30", "price": 26},
    {"size": "25x25", "price": 28},
    {"size": "25x33", "price": 30},
    {"size": "25x38", "price": 32},
    {"size": "28x36", "price": 34},
    {"size": "A3", "price": 36},
    {"size": "30x40", "price": 38},
    {"size": "30x45", "price": 40},
    {"size": "40x50", "price": 42},
    {"size": "A2", "price": 44},
    {"size": "40x60", "price": 46},
    {"size": "50x60", "price": 48},
    {"size": "60x90", "price": 50},
]


@extend_schema(
    tags=["Pricing"],
    summary="List print sizes and prices",
    description="Public endpoint returning the canonical print sizes and unit prices.",
    responses={
        200: inline_serializer(
            name="PrintPriceItem",
            fields={
                "size": drf_serializers.CharField(),
                "price": drf_serializers.IntegerField(),
            },
            many=True,
        )
    },
)
class PrintPricesView(APIView):
    """Public endpoint returning the canonical print sizes and prices."""

    permission_classes = [AllowAny]

    def get(self, request):
        return Response(PRINT_PRICES)
