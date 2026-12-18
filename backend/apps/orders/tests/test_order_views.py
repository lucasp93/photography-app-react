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


def test_guest_checkout_with_photos_and_order_permissions(user_factory):
    from rest_framework.test import APIClient
    from apps.albums.models import Album
    from apps.photos.models import Photo

    logged_user = user_factory(
        username="logged_buyer",
        email="buyer@example.com",
        role="user",
    )
    # Role-based admin even if is_staff was previously False in DB
    role_admin = user_factory(
        username="role_only_admin",
        email="roleadmin@example.com",
        role="admin",
    )
    type(role_admin).objects.filter(pk=role_admin.pk).update(is_staff=False)
    role_admin.refresh_from_db()

    anon_client = APIClient()
    user_client = APIClient()
    user_client.force_authenticate(user=logged_user)
    adm_client = APIClient()
    adm_client.force_authenticate(user=role_admin)

    album = Album.objects.create(name="Order Album", event="weddings", author="Jane")
    photo = Photo.objects.create(
        name="Ordered Photo",
        author="Jane",
        url="https://example.com/p.jpg",
        album=album,
    )

    list_url = reverse("order-list")
    mine_url = reverse("order-mine")
    guest_payload = {
        "client_name": "Guest Buyer",
        "client_email": "guest@example.com",
        "client_contact": "+33612345678",
        "price": 44,
        "photo_ids": [photo.id],
    }
    user_payload = {
        "client_name": "Logged User",
        "client_email": "custom-delivery@example.com",
        "client_contact": "+33612345678",
        "price": 88,
        "photo_ids": [photo.id],
    }

    # Guest, logged-in user, and admin can all create orders
    guest_create = anon_client.post(list_url, guest_payload, format="json")
    assert guest_create.status_code == status.HTTP_201_CREATED
    guest_order = Order.objects.get(pk=guest_create.data["id"])
    assert guest_order.user_id is None
    assert list(guest_order.photos.values_list("id", flat=True)) == [photo.id]

    user_create = user_client.post(list_url, user_payload, format="json")
    assert user_create.status_code == status.HTTP_201_CREATED
    user_order = Order.objects.get(pk=user_create.data["id"])
    assert user_order.user_id == logged_user.id

    # Non-logged user cannot list orders or call /mine/
    assert anon_client.get(list_url).status_code == status.HTTP_401_UNAUTHORIZED
    assert anon_client.get(mine_url).status_code == status.HTTP_401_UNAUTHORIZED

    # Logged-in regular user lists ONLY their own orders (matched by user_id, even with different email)
    user_list = user_client.get(list_url)
    assert user_list.status_code == status.HTTP_200_OK
    assert [o["id"] for o in user_list.data] == [user_order.id]

    user_mine = user_client.get(mine_url)
    assert user_mine.status_code == status.HTTP_200_OK
    assert [o["id"] for o in user_mine.data] == [user_order.id]

    # Logged-in regular user cannot edit or delete orders (even their own)
    user_detail_url = reverse("order-detail", kwargs={"pk": user_order.id})
    assert (
        user_client.patch(user_detail_url, {"status": "confirmed"}, format="json").status_code
        == status.HTTP_403_FORBIDDEN
    )
    assert user_client.delete(user_detail_url).status_code == status.HTTP_403_FORBIDDEN

    # Admin user (role='admin') can list ALL orders, edit, and delete
    admin_list = adm_client.get(list_url)
    assert admin_list.status_code == status.HTTP_200_OK
    assert {o["id"] for o in admin_list.data} == {guest_order.id, user_order.id}

    admin_patch = adm_client.patch(
        user_detail_url, {"status": "confirmed"}, format="json"
    )
    assert admin_patch.status_code == status.HTTP_200_OK
    assert admin_patch.data["status"] == "confirmed"

    guest_detail_url = reverse("order-detail", kwargs={"pk": guest_order.id})
    assert adm_client.delete(guest_detail_url).status_code == status.HTTP_204_NO_CONTENT
