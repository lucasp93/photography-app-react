from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from django.core.cache import cache
from django.urls import reverse
from google.genai import errors
from rest_framework import status

from apps.print_prices import PRINT_PRICES


@pytest.fixture(autouse=True)
def clear_throttle_cache():
    cache.clear()
    yield
    cache.clear()


def test_print_prices_public_endpoint(api_client):
    response = api_client.get(reverse("print-prices"))
    assert response.status_code == status.HTTP_200_OK
    assert response.data == PRINT_PRICES
    assert all("size" in item and "price" in item for item in response.data)


def test_chat_rejects_empty_message(api_client):
    response = api_client.post(reverse("chat-bot"), {"message": "   "}, format="json")
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "error" in response.data


@patch("apps.chatbot.views.genai.Client")
def test_chat_returns_reply_from_gemini(mock_client_cls, api_client):
    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = SimpleNamespace(
        text="Prints start at $10."
    )
    mock_client_cls.return_value = mock_client

    response = api_client.post(
        reverse("chat-bot"),
        {"message": "What are your print prices?", "history": []},
        format="json",
    )

    assert response.status_code == status.HTTP_200_OK
    assert response.data == {"reply": "Prints start at $10."}


@patch("apps.chatbot.views.genai.Client")
def test_chat_falls_back_to_next_model_on_retryable_error(mock_client_cls, api_client):
    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = [
        errors.APIError(503, {"error": {"message": "Unavailable"}}),
        SimpleNamespace(text="Fallback model response"),
    ]
    mock_client_cls.return_value = mock_client

    response = api_client.post(
        reverse("chat-bot"),
        {"message": "Hello"},
        format="json",
    )

    assert response.status_code == status.HTTP_200_OK
    assert response.data == {"reply": "Fallback model response"}
    assert mock_client.models.generate_content.call_count == 2


@patch("apps.chatbot.views.genai.Client")
def test_chat_rate_limit_throttles_after_twenty_requests(mock_client_cls, api_client):
    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = SimpleNamespace(text="OK")
    mock_client_cls.return_value = mock_client

    url = reverse("chat-bot")
    for _ in range(20):
        resp = api_client.post(url, {"message": "Ping"}, format="json")
        assert resp.status_code == status.HTTP_200_OK

    throttled = api_client.post(url, {"message": "Ping 21"}, format="json")
    assert throttled.status_code == status.HTTP_429_TOO_MANY_REQUESTS


def test_build_system_prompt_formats_albums_as_named_markdown_links():
    from apps.albums.models import Album
    from apps.chatbot.views import build_system_prompt

    album = Album.objects.create(name="Golden Hour", event="weddings", author="Jane")
    prompt = build_system_prompt()

    assert f"[Golden Hour](/albums/{album.id})" in prompt
    assert 'NEVER show raw paths like "/albums/18"' in prompt
    assert "hello@test.com" in prompt
    assert "+1 (555) 234-5678" in prompt
    assert "123 Creative Studio Way, New York, NY 10001" in prompt
