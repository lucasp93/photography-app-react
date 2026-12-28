import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from apps.albums.models import Album
from apps.photos.models import Photo
from apps.reviews.models import UserReview
from apps.users.models import User


@pytest.mark.django_db
class TestUserReviewsAPI:
    def setup_method(self):
        self.client = APIClient()
        self.user1 = User.objects.create_user(
            username="alice",
            email="alice@test.com",
            password="password123",
            first_name="Alice",
            last_name="Smith",
            role="user",
        )
        self.user2 = User.objects.create_user(
            username="bob",
            email="bob@test.com",
            password="password123",
            role="user",
        )
        self.album = Album.objects.create(
            name="Summer Wedding", event="weddings", author="Studio"
        )
        self.other_album = Album.objects.create(
            name="Kids Party", event="birthday", author="Studio"
        )
        self.photo = Photo.objects.create(
            name="First Dance",
            author="Studio",
            url="https://example.com/1.jpg",
            album=self.album,
        )
        self.other_photo = Photo.objects.create(
            name="Cake",
            author="Studio",
            url="https://example.com/2.jpg",
            album=self.other_album,
        )

    def test_guest_cannot_create_review_but_can_list_and_view_summary(self):
        list_url = reverse("user-review-list")
        summary_url = reverse("user-review-summary")

        assert self.client.get(list_url).status_code == 200
        summary_res = self.client.get(summary_url)
        assert summary_res.status_code == 200
        assert summary_res.data == {"count": 0, "average_rating": 0.0}

        post_res = self.client.post(
            list_url,
            {
                "album": self.album.id,
                "photo": self.photo.id,
                "rating": 5,
                "comment": "Amazing!",
            },
            format="json",
        )
        assert post_res.status_code == 401

    def test_user_can_create_only_one_review_and_summary_updates(self):
        self.client.force_authenticate(user=self.user1)
        list_url = reverse("user-review-list")

        res1 = self.client.post(
            list_url,
            {
                "album": self.album.id,
                "photo": self.photo.id,
                "rating": 5,
                "comment": "Loved our wedding photos!",
            },
            format="json",
        )
        assert res1.status_code == 201
        assert res1.data["album_name"] == "Summer Wedding"
        assert res1.data["photo_name"] == "First Dance"
        assert res1.data["user_name"] == "Alice Smith"

        # Second review by same user is blocked
        res2 = self.client.post(
            list_url,
            {
                "album": self.album.id,
                "photo": self.photo.id,
                "rating": 4,
                "comment": "Trying a second review",
            },
            format="json",
        )
        assert res2.status_code == 400
        assert UserReview.objects.count() == 1

        # Second user adds a 3-star review -> average should be 4.0
        self.client.force_authenticate(user=self.user2)
        res3 = self.client.post(
            list_url,
            {
                "album": self.album.id,
                "photo": self.photo.id,
                "rating": 3,
                "comment": "Good overall.",
            },
            format="json",
        )
        assert res3.status_code == 201

        summary_res = self.client.get(reverse("user-review-summary"))
        assert summary_res.data == {"count": 2, "average_rating": 4.0}

    def test_validates_comment_max_length_and_photo_album_match(self):
        self.client.force_authenticate(user=self.user1)
        list_url = reverse("user-review-list")

        too_long = self.client.post(
            list_url,
            {
                "album": self.album.id,
                "photo": self.photo.id,
                "rating": 5,
                "comment": "x" * 201,
            },
            format="json",
        )
        assert too_long.status_code == 400

        mismatch = self.client.post(
            list_url,
            {
                "album": self.album.id,
                "photo": self.other_photo.id,
                "rating": 5,
                "comment": "Wrong album photo",
            },
            format="json",
        )
        assert mismatch.status_code == 400
