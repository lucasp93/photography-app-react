from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.discounts.models import Discount
from apps.orders.models import Order


def test_discount_lifecycle_validation_and_order_usage(user_factory):
    admin = user_factory(username="disc_admin", email="dadmin@example.com", role="admin")
    buyer = user_factory(username="disc_buyer", email="dbuyer@example.com", role="user")

    anon_client = APIClient()
    buyer_client = APIClient()
    buyer_client.force_authenticate(user=buyer)
    admin_client = APIClient()
    admin_client.force_authenticate(user=admin)

    discounts_url = reverse("discount-list")
    validate_url = reverse("discount-validate")
    orders_url = reverse("order-list")
    mine_url = reverse("order-mine")

    # Non-admin cannot create discounts
    assert (
        buyer_client.post(
            discounts_url,
            {"code": "SAVE30", "percentage": 30, "max_uses": 2},
            format="json",
        ).status_code
        == status.HTTP_403_FORBIDDEN
    )

    # Admin creates discount with max_uses=2 -> uses_left defaults to 2, status="unused"
    created = admin_client.post(
        discounts_url,
        {"code": "save30", "percentage": 30, "max_uses": 2},
        format="json",
    )
    assert created.status_code == status.HTTP_201_CREATED
    assert created.data["code"] == "SAVE30"
    assert created.data["uses_left"] == 2
    assert created.data["status"] == "unused"

    # Public guest can validate discount code at checkout
    valid_resp = anon_client.post(validate_url, {"code": "save30"}, format="json")
    assert valid_resp.status_code == status.HTTP_200_OK
    assert valid_resp.data["code"] == "SAVE30"
    assert valid_resp.data["percentage"] == 30

    # Order 1 uses SAVE30 -> uses_left becomes 1, status remains "unused"
    order_1 = buyer_client.post(
        orders_url,
        {
            "client_name": "Buyer One",
            "client_email": "buyer1@example.com",
            "client_contact": "+33612345678",
            "price": 70,
            "discount_code": "SAVE30",
        },
        format="json",
    )
    assert order_1.status_code == status.HTTP_201_CREATED
    assert order_1.data["discount_code"] == "SAVE30"
    assert order_1.data["discount_percentage"] == 30

    discount = Discount.objects.get(code="SAVE30")
    assert discount.uses_left == 1
    assert discount.status == "unused"

    # Order 2 uses SAVE30 -> uses_left becomes 0, status flips to "used"
    order_2 = anon_client.post(
        orders_url,
        {
            "client_name": "Guest Two",
            "client_email": "guest2@example.com",
            "client_contact": "+33612345678",
            "price": 140,
            "discount_code": "save30",
        },
        format="json",
    )
    assert order_2.status_code == status.HTTP_201_CREATED
    discount.refresh_from_db()
    assert discount.uses_left == 0
    assert discount.status == "used"

    # Exhausted ("used") discount fails validation and cannot be used on Order 3
    assert (
        anon_client.post(validate_url, {"code": "SAVE30"}, format="json").status_code
        == status.HTTP_400_BAD_REQUEST
    )
    order_3 = anon_client.post(
        orders_url,
        {
            "client_name": "Guest Three",
            "client_email": "guest3@example.com",
            "client_contact": "+33612345678",
            "price": 100,
            "discount_code": "SAVE30",
        },
        format="json",
    )
    assert order_3.status_code == status.HTTP_400_BAD_REQUEST
    assert Order.objects.count() == 2

    # Logged-in buyer sees discount_code on /api/orders/mine/
    mine_resp = buyer_client.get(mine_url)
    assert mine_resp.status_code == status.HTTP_200_OK
    assert mine_resp.data[0]["discount_code"] == "SAVE30"


def test_discount_expiration_uniqueness_and_scheduled_email_dispatch(
    user_factory, mailoutbox
):
    from datetime import timedelta
    from unittest.mock import patch
    from django.utils import timezone
    from apps.tasks import send_discount_codes_email_task

    admin = user_factory(username="exp_admin", email="expadmin@example.com", role="admin")
    u1 = user_factory(username="user_one", email="u1@example.com", role="user")
    u2 = user_factory(username="user_two", email="u2@example.com", role="user")

    admin_client = APIClient()
    admin_client.force_authenticate(user=admin)
    anon_client = APIClient()

    discounts_url = reverse("discount-list")
    validate_url = reverse("discount-validate")
    send_url = reverse("discount-send-email")

    future_date = (timezone.localdate() + timedelta(days=7)).isoformat()
    created = admin_client.post(
        discounts_url,
        {
            "code": "SPRING20",
            "percentage": 20,
            "max_uses": 10,
            "expires_at": future_date,
        },
        format="json",
    )
    assert created.status_code == status.HTTP_201_CREATED
    assert created.data["expires_at"] == future_date
    assert created.data["is_expired"] is False

    # Duplicate code check (case-insensitive)
    dup = admin_client.post(
        discounts_url,
        {"code": "spring20", "percentage": 15, "max_uses": 5},
        format="json",
    )
    assert dup.status_code == status.HTTP_400_BAD_REQUEST
    assert "code" in dup.data

    # Immediate email dispatch queues delay()
    with patch("apps.notifications.send_discount_codes_email_task") as mock_task:
        resp_now = admin_client.post(
            send_url,
            {
                "user_ids": [u1.id, u2.id],
                "discount_ids": [created.data["id"]],
                "subject": "Spring Sale!",
                "message": "Enjoy your code SPRING20 for 20% off!",
            },
            format="json",
        )
        assert resp_now.status_code == status.HTTP_200_OK
        assert resp_now.data["recipients_count"] == 2
        assert resp_now.data["scheduled_for"] is None
        mock_task.delay.assert_called_once()

    # Scheduled email dispatch queues apply_async(..., eta=...)
    schedule_date = (timezone.localdate() + timedelta(days=3)).isoformat()
    with patch("apps.notifications.send_discount_codes_email_task") as mock_task:
        resp_later = admin_client.post(
            send_url,
            {
                "user_ids": [u1.id],
                "discount_ids": [created.data["id"]],
                "subject": "Scheduled Promo",
                "message": "Use code SPRING20 this weekend!",
                "send_at": schedule_date,
            },
            format="json",
        )
        assert resp_later.status_code == status.HTTP_200_OK
        assert resp_later.data["scheduled_for"] is not None
        mock_task.apply_async.assert_called_once()

    # Verify the Celery task itself delivers messages through Django email backend
    send_discount_codes_email_task(
        ["u1@example.com", "u2@example.com"],
        "Spring Sale!",
        "Enjoy SPRING20!",
    )
    assert len(mailoutbox) == 2
    assert {m.to[0] for m in mailoutbox} == {"u1@example.com", "u2@example.com"}

    # Expired discount is rejected at validation and order creation
    disc = Discount.objects.get(pk=created.data["id"])
    disc.expires_at = timezone.localdate() - timedelta(days=1)
    disc.save()

    assert (
        anon_client.post(validate_url, {"code": "SPRING20"}, format="json").status_code
        == status.HTTP_400_BAD_REQUEST
    )
    assert (
        anon_client.post(
            reverse("order-list"),
            {
                "client_name": "Late Buyer",
                "client_email": "late@example.com",
                "client_contact": "+33612345678",
                "price": 80,
                "discount_code": "SPRING20",
            },
            format="json",
        ).status_code
        == status.HTTP_400_BAD_REQUEST
    )
