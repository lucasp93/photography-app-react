from django.contrib import admin

from .models import UserReview


@admin.register(UserReview)
class UserReviewAdmin(admin.ModelAdmin):
    list_display = ("user", "album", "photo", "rating", "created_at")
    list_filter = ("rating", "album")
    search_fields = ("user__username", "user__email", "comment")
