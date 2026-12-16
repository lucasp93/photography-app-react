from django.urls import reverse
from rest_framework import status
from apps.orders.models import Order
from django.utils import timezone


def test_list_orders(jwt_admin_client):
    Order.objects.create(
        order_number="ORD-5231",
        client_name="John Doe",
        client_email="john@example.com",
        client_contact="+33612345678",
        price=200,
        created_at=timezone.now(),
        updated_at=timezone.now(),
    )

    Order.objects.create(
        order_number="ORD-5678",
        client_name="Jane Doe",
        client_email="jane@example.com",
        client_contact="+33612345678",
        price=100,
        created_at=timezone.now(),
        updated_at=timezone.now(),
    )

    url = reverse("order-list")
    response = jwt_admin_client.get(url)

    assert response.status_code == status.HTTP_200_OK
    assert len(response.data) == 2


def test_create_order(jwt_admin_client):
    url = reverse("order-list")
    payload = {
        "order_number": "ORD-1234",
        "client_name": "John Doe",
        "client_email": "john@example.com",
        "client_contact": "+33612345678",
        "price": 200,
    }
    response = jwt_admin_client.post(url, payload, format="json")

    assert response.status_code == status.HTTP_201_CREATED
    assert Order.objects.filter(order_number="ORD-1234").exists()


def test_filter_or_search_orders(jwt_admin_client):
    Order.objects.create(
        order_number="ORD-4321",
        client_name="Tom Joe",
        client_email="tom@example.com",
        client_contact="+33612345678",
        price=50,
        created_at=timezone.now(),
        updated_at=timezone.now(),
    )

    url = reverse("order-list")
    response = jwt_admin_client.get(f"{url}?search=Joe")

    assert response.status_code == status.HTTP_200_OK
    assert len(response.data) == 1
    assert response.data[0]["client_name"] == "Tom Joe"


def test_create_order_idempotency_key_prevents_duplicates(api_client):
    url = reverse("order-list")
    payload = {
        "client_name": "Alice Smith",
        "client_email": "alice@example.com",
        "client_contact": "+33612345678",
        "price": 120,
    }

    first = api_client.post(
        url, payload, format="json", HTTP_IDEMPOTENCY_KEY="idem-key-123"
    )
    assert first.status_code == status.HTTP_201_CREATED

    second = api_client.post(
        url, payload, format="json", HTTP_IDEMPOTENCY_KEY="idem-key-123"
    )
    assert second.status_code == status.HTTP_200_OK
    assert second.data["id"] == first.data["id"]
    assert Order.objects.filter(idempotency_key="idem-key-123").count() == 1


def test_guest_checkout_with_photos_and_admin_only_order_management(
    regular_user, admin_user
):
    from rest_framework.test import APIClient
    from apps.albums.models import Album
    from apps.photos.models import Photo

    anon_client = APIClient()
    user_client = APIClient()
    user_client.force_authenticate(user=regular_user)
    adm_client = APIClient()
    adm_client.force_authenticate(user=admin_user)

    album = Album.objects.create(name="Order Album", event="weddings", author="Jane")
    photo = Photo.objects.create(
        name="Ordered Photo",
        author="Jane",
        url="https://example.com/p.jpg",
        album=album,
    )

    list_url = reverse("order-list")
    payload = {
        "client_name": "Guest Buyer",
        "client_email": "guest@example.com",
        "client_contact": "+33612345678",
        "price": 44,
        "photo_ids": [photo.id],
    }

    create_resp = anon_client.post(list_url, payload, format="json")
    assert create_resp.status_code == status.HTTP_201_CREATED
    order = Order.objects.get(pk=create_resp.data["id"])
    assert list(order.photos.values_list("id", flat=True)) == [photo.id]

    detail_url = reverse("order-detail", kwargs={"pk": order.id})
    assert anon_client.get(list_url).status_code == status.HTTP_401_UNAUTHORIZED
    assert user_client.get(list_url).status_code == status.HTTP_403_FORBIDDEN
    assert user_client.delete(detail_url).status_code == status.HTTP_403_FORBIDDEN
    assert adm_client.delete(detail_url).status_code == status.HTTP_204_NO_CONTENT
