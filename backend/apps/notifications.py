from datetime import datetime
from typing import Optional

from django.utils import timezone

from .tasks import (
    send_discount_codes_email_task,
    send_order_confirmation_email,
    send_password_reset_email_task,
    send_reservation_cancelled_email_task,
)


def notify_order_created(order_id: int) -> None:
    """Dispatch an asynchronous order confirmation notification."""
    send_order_confirmation_email.delay(order_id)


def notify_password_reset(recipient_email: str, reset_url: str) -> None:
    """Dispatch an asynchronous password reset notification."""
    send_password_reset_email_task.delay(recipient_email, reset_url)


def notify_reservation_cancelled(reservation_id: int) -> None:
    """Dispatch an asynchronous reservation cancellation notification."""
    send_reservation_cancelled_email_task.delay(reservation_id)


def notify_discount_codes(
    recipient_emails: list[str],
    subject: str,
    message_body: str,
    send_at: Optional[datetime] = None,
) -> None:
    """Dispatch discount code emails immediately or scheduled for a future ETA."""
    if send_at is not None and send_at > timezone.now():
        send_discount_codes_email_task.apply_async(
            args=[recipient_emails, subject, message_body],
            eta=send_at,
        )
    else:
        send_discount_codes_email_task.delay(recipient_emails, subject, message_body)
