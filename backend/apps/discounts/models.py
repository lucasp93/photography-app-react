from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone


class Discount(models.Model):
    STATUS_CHOICES = (
        ("unused", "Unused"),
        ("used", "Used"),
    )

    code = models.CharField(max_length=50, unique=True)
    percentage = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(100)]
    )
    max_uses = models.PositiveIntegerField(
        default=1,
        validators=[MinValueValidator(1)],
    )
    uses_left = models.PositiveIntegerField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="unused",
    )
    expires_at = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "discounts"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.code} ({self.percentage}%)"

    @property
    def is_expired(self) -> bool:
        return bool(self.expires_at and self.expires_at < timezone.localdate())

    def save(self, *args, **kwargs):
        self.code = self.code.strip().upper()
        if self.uses_left is None:
            self.uses_left = self.max_uses
        elif self.uses_left > self.max_uses:
            self.uses_left = self.max_uses
        self.status = "used" if self.uses_left <= 0 else "unused"
        super().save(*args, **kwargs)
