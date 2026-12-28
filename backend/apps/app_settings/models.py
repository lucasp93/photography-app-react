from django.db import models


class AppSetting(models.Model):
    TYPE_CHOICES = (
        ("orders", "Orders"),
        ("albums", "Albums"),
        ("users", "Users"),
        ("contact", "Contact"),
        ("brands", "Brands"),
    )

    VALUE_TYPE_CHOICES = (
        ("string", "String"),
        ("number", "Number"),
        ("json", "JSON"),
    )

    key = models.CharField(max_length=100, unique=True)
    label = models.CharField(max_length=150)
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    value_type = models.CharField(
        max_length=20,
        choices=VALUE_TYPE_CHOICES,
        default="string",
    )
    value = models.JSONField(default=dict, blank=True)
    description = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "app_settings"
        ordering = ["type", "key"]

    def __str__(self):
        return f"[{self.type}] {self.key}"
