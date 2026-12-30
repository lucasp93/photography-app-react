from celery import shared_task
from django.conf import settings
from django.core.mail import (
    EmailMessage,
    EmailMultiAlternatives,
    get_connection,
)
from django.template.loader import render_to_string

from .orders.models import Order
from .reservations.models import Reservation
from .users.models import User


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def send_order_confirmation_email(self, order_id):
    """
    Asynchronous task to send an order confirmation email.
    """
    try:
        order = Order.objects.get(pk=order_id)
        photos = list(order.photos.select_related("album").all())

        photos_text = "\n".join(
            f"- {photo.name} ({photo.size})"
            + (f" — {photo.album.name} by {photo.album.author}" if photo.album else "")
            for photo in photos
        ) or "No photos attached."

        subject = f"Order Confirmation - {order.order_number}"
        text_context = (
            f"Hi {order.client_name},\n\n"
            f"Thank you for your order!\n"
            f"Order number: {order.order_number}\n"
            f"Total price: ${order.price}\n\n"
            f"Ordered photos:\n{photos_text}\n\n"
            f"We will process it shortly."
        )
        recipient_list = [order.client_email]
        from_email = settings.DEFAULT_FROM_EMAIL

        html_content = render_to_string(
            "emails/order_confirmation.html",
            {
                "order": order,
                "photos": photos,
            },
        )
        email = EmailMultiAlternatives(
            subject, text_context, from_email, recipient_list
        )
        email.attach_alternative(html_content, "text/html")
        email.send()
    except Order.DoesNotExist:
        # Avoid retrying if the order doesnt exist
        pass
    except Exception as exc:
        # Retry task after exponential backoff in case of SMTP errors
        raise self.retry(exc=exc, countdown=60)


@shared_task(bind=True, max_retries=3, default_retry_delay=30)
def send_password_reset_email_task(self, recipient_email: str, reset_url: str):
    """
    Asynchronous task to send an email with a link where the user can update their password.
    """
    subject = "Password Reset Confirmation"
    message = (
        f"Hi,\n\n"
        f"You requested to update your password.\n"
        f"Please click the link below to proceed:\n"
        f"{reset_url}/\n\n"
        f"If you did not request this, please ignore this email."
    )

    connection = get_connection()
    connection.open()
    try:
        email = EmailMessage(
            subject=subject,
            body=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[recipient_email],
            connection=connection,
        )

        email.send(fail_silently=False)
        connection.close()
    except User.DoesNotExist:
        pass
    except Exception as exc:
        raise self.retry(exc=exc, countdown=60)


@shared_task(bind=True, max_retries=3, default_retry_delay=30)
def send_reservation_cancelled_email_task(self, reservation_id: int):
    """Asynchronous task to notify a customer when a reservation is cancelled."""
    try:
        reservation = Reservation.objects.select_related("user").get(pk=reservation_id)
        if not reservation.user.email:
            return

        subject = f"Reservation Cancelled - {reservation.date}"
        body = (
            f"Hi {reservation.user.first_name or reservation.user.username},\n\n"
            f"Your {reservation.reservation_type} reservation ({reservation.event_type}) "
            f"scheduled for {reservation.date} from {reservation.start_time.strftime('%H:%M')} "
            f"to {reservation.end_time.strftime('%H:%M')} has been cancelled.\n\n"
            f"Cancelled by: {reservation.cancelled_by or 'admin'}\n"
            f"Reason: {reservation.cancellation_reason}\n\n"
            f"If you have any questions, please contact us."
        )
        email = EmailMessage(
            subject=subject,
            body=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[reservation.user.email],
        )
        email.send(fail_silently=False)
    except Reservation.DoesNotExist:
        pass
    except Exception as exc:
        raise self.retry(exc=exc, countdown=60)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def send_discount_codes_email_task(
    self,
    recipient_emails: list[str],
    subject: str,
    message_body: str,
):
    """
    Asynchronous (or ETA-scheduled) task to email discount codes to selected users.
    """
    if not recipient_emails:
        return

    connection = get_connection()
    connection.open()
    try:
        messages = [
            EmailMessage(
                subject=subject,
                body=message_body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[email_addr],
                connection=connection,
            )
            for email_addr in recipient_emails
            if email_addr
        ]
        if messages:
            connection.send_messages(messages)
    except Exception as exc:
        raise self.retry(exc=exc, countdown=60)
    finally:
        connection.close()
