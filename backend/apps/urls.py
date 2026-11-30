from django.urls import path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
)

from apps.chatbot.views import ChatView
from apps.print_prices import PrintPricesView

from apps.users.serializers import CustomTokenObtainPairSerializer


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


urlpatterns = [
    # JWT Auth Endpoints
    # Endpoint to get the access and refresh token (login)
    path("token/", CustomTokenObtainPairView.as_view(), name="token_obtain_pair"),
    # Endpoint to get a new access token using a refresh token
    path("token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("token/verify/", TokenVerifyView.as_view(), name="token_verify"),
    # Gemini chatbot
    path("chat/", ChatView.as_view(), name="chat-bot"),
    # Print prices
    path("print-prices/", PrintPricesView.as_view(), name="print-prices"),
]
