from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.announcements.models import Announcement


def test_announcements_public_read_and_admin_crud(user_factory):
    admin = user_factory(username="ann_admin", email="aadmin@example.com", role="admin")
    regular = user_factory(username="ann_user", email="auser@example.com", role="user")

    anon_client = APIClient()
    user_client = APIClient()
    user_client.force_authenticate(user=regular)
    admin_client = APIClient()
    admin_client.force_authenticate(user=admin)

    list_url = reverse("announcement-list")

    # Non-admin cannot create announcements
    assert (
        user_client.post(
            list_url,
            {
                "text_en": "**30% off** this month",
                "text_es": "**30% de descuento** este mes",
                "type": "discount",
                "enabled": True,
            },
            format="json",
        ).status_code
        == status.HTTP_403_FORBIDDEN
    )

    # Admin creates enabled and disabled announcements
    a1 = admin_client.post(
        list_url,
        {
            "text_en": "**30% off** this month",
            "text_es": "**30% de descuento** este mes",
            "type": "discount",
            "enabled": True,
        },
        format="json",
    )
    assert a1.status_code == status.HTTP_201_CREATED
    assert a1.data["enabled"] is True

    a2 = admin_client.post(
        list_url,
        {
            "text_en": "Hidden promo",
            "text_es": "Promo oculta",
            "type": "promotion",
            "enabled": False,
        },
        format="json",
    )
    assert a2.status_code == status.HTTP_201_CREATED
    assert a2.data["enabled"] is False

    # Public can list all or filter ?enabled=true
    public_enabled = anon_client.get(f"{list_url}?enabled=true")
    assert public_enabled.status_code == status.HTTP_200_OK
    assert len(public_enabled.data) == 1
    assert public_enabled.data[0]["id"] == a1.data["id"]

    # Admin can toggle enabled via PATCH
    detail_url = reverse("announcement-detail", kwargs={"pk": a2.data["id"]})
    assert (
        user_client.patch(detail_url, {"enabled": True}, format="json").status_code
        == status.HTTP_403_FORBIDDEN
    )
    toggled = admin_client.patch(detail_url, {"enabled": True}, format="json")
    assert toggled.status_code == status.HTTP_200_OK
    assert toggled.data["enabled"] is True

    # Admin can delete
    assert admin_client.delete(detail_url).status_code == status.HTTP_204_NO_CONTENT
    assert Announcement.objects.count() == 1
