from datetime import timedelta

from django.db.models import Q
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.exceptions import APIException, AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from ..users.models import User

MAX_FAILED_LOGIN_ATTEMPTS = 5
LOGIN_LOCKOUT_DURATION = timedelta(minutes=10)


class AccountLockedException(APIException):
    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    default_detail = "Too many failed login attempts. Please try again later."
    default_code = "account_locked"


class UserSerializer(serializers.ModelSerializer):
    role = serializers.ChoiceField(
        choices=User.ROLE_CHOICES,
        error_messages={"invalid_choice": "Invalid role. Must be one of: admin, editor, user"}
    )

    class Meta:
        model = User
        fields = ["id", "username", "role", "email", "first_name", "last_name", "password", "date_joined", "updated_at", "last_login"]
        read_only_fields = ["id", "date_joined", "updated_at"]

    def create(self, validated_data):
        # Extract password from validated_data
        password = validated_data.pop("password", None)

        # Instantiate user without raw password
        user = self.Meta.model(**validated_data)

        if password:
            # hash password
            user.set_password(password)
        user.save()
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Allow authentication using either username or email with lockout after failed attempts."""

    def validate(self, attrs):
        identifier = attrs.get(self.username_field, "").strip()
        user = User.objects.filter(
            Q(username=identifier) | Q(email__iexact=identifier)
        ).first()
        now = timezone.now()

        if user:
            if user.locked_until and user.locked_until > now:
                raise AccountLockedException()
            attrs[self.username_field] = user.username

        try:
            data = super().validate(attrs)
        except AuthenticationFailed:
            if user:
                if user.locked_until and user.locked_until <= now:
                    attempts = 1
                else:
                    attempts = user.failed_login_attempts + 1

                user.failed_login_attempts = attempts
                if attempts >= MAX_FAILED_LOGIN_ATTEMPTS:
                    user.locked_until = now + LOGIN_LOCKOUT_DURATION
                    user.save(update_fields=["failed_login_attempts", "locked_until"])
                    raise AccountLockedException()

                user.save(update_fields=["failed_login_attempts"])
            raise

        if user and (user.failed_login_attempts > 0 or user.locked_until is not None):
            user.failed_login_attempts = 0
            user.locked_until = None
            user.save(update_fields=["failed_login_attempts", "locked_until"])

        return data