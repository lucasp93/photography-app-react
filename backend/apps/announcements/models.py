from django.db import models


class Announcement(models.Model):
    TYPE_CHOICES = (
        ("discount", "Discount"),
        ("delivery", "Delivery"),
        ("promotion", "Promotion"),
        ("info", "Info"),
    )

    text_en = models.TextField()
    text_es = models.TextField()
    type = models.CharField(
        max_length=30,
        choices=TYPE_CHOICES,
        default="info",
    )
    enabled = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "announcements"
        ordering = ["id"]

    def __str__(self):
        return f"[{self.type}] {self.text_en[:40]}"
