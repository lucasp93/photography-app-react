import React, { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import type { Reservation } from '../interfaces/interfaces';

interface CancelReservationDialogProps {
    reservation: Reservation | null;
    onClose: () => void;
    onConfirm: (reservation: Reservation, reason: string) => Promise<void>;
}

export const CancelReservationDialog: React.FC<CancelReservationDialogProps> = ({
    reservation,
    onClose,
    onConfirm,
}) => {
    const { t } = useTranslation();
    const [reason, setReason] = useState<string>('');
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleClose = () => {
        if (submitting) return;
        setReason('');
        setError(null);
        onClose();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!reservation) return;
        const trimmed = reason.trim();
        if (!trimmed) {
            setError(t('reservationsPage.cancelDialog.reasonRequired'));
            return;
        }
        setSubmitting(true);
        setError(null);
        try {
            await onConfirm(reservation, trimmed);
            setReason('');
            onClose();
        } catch (err) {
            console.error('Failed to cancel reservation:', err);
            setError(t('reservationsPage.cancelDialog.cancelError'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={Boolean(reservation)} onClose={handleClose} fullWidth maxWidth="sm">
            <form onSubmit={handleSubmit}>
                <DialogTitle>{t('reservationsPage.cancelDialog.title')}</DialogTitle>
                <DialogContent className="flex flex-col gap-3 pt-2">
                    {error && <Alert severity="error">{error}</Alert>}
                    {reservation && (
                        <div className="flex flex-col gap-1 text-sm text-neutral-600">
                            <Typography variant="body2" color="text.secondary">
                                <strong>{t('reservationsPage.table.date')}:</strong>{' '}
                                {reservation.date}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                <strong>{t('reservationsPage.table.time')}:</strong>{' '}
                                {reservation.start_time.slice(0, 5)} -{' '}
                                {reservation.end_time.slice(0, 5)}
                            </Typography>
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                className="capitalize"
                            >
                                <strong>{t('reservationsPage.table.eventType')}:</strong>{' '}
                                {t(`events.${reservation.event_type}`, {
                                    defaultValue: reservation.event_type,
                                })}
                            </Typography>
                        </div>
                    )}
                    <TextField
                        label={t('reservationsPage.cancelDialog.reasonLabel')}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        multiline
                        rows={3}
                        required
                        fullWidth
                        slotProps={{ htmlInput: { maxLength: 500 } }}
                    />
                </DialogContent>
                <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
                    <Button onClick={handleClose} disabled={submitting}>
                        {t('reservationsPage.cancelDialog.close')}
                    </Button>
                    <Button
                        type="submit"
                        color="error"
                        variant="contained"
                        disabled={submitting}
                    >
                        {submitting
                            ? t('reservationsPage.cancelDialog.cancelling')
                            : t('reservationsPage.cancelDialog.confirm')}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};

interface CancellationReasonDialogProps {
    reservation: Reservation | null;
    onClose: () => void;
}

export const CancellationReasonDialog: React.FC<CancellationReasonDialogProps> = ({
    reservation,
    onClose,
}) => {
    const { t } = useTranslation();

    return (
        <Dialog open={Boolean(reservation)} onClose={onClose} fullWidth maxWidth="xs">
            <DialogTitle>{t('reservationsPage.reasonDialog.title')}</DialogTitle>
            <DialogContent className="flex flex-col gap-2">
                {reservation && (
                    <>
                        <Typography variant="caption" color="text.secondary">
                            {t('reservationsPage.reasonDialog.cancelledBy', {
                                actor: reservation.cancelled_by || 'admin',
                            })}
                        </Typography>
                        <Typography variant="body1">
                            {reservation.cancellation_reason || '—'}
                        </Typography>
                    </>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>
                    {t('reservationsPage.cancelDialog.close')}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

interface ReservationDescriptionDialogProps {
    reservation: Reservation | null;
    onClose: () => void;
}

export const ReservationDescriptionDialog: React.FC<
    ReservationDescriptionDialogProps
> = ({ reservation, onClose }) => {
    const { t } = useTranslation();

    return (
        <Dialog open={Boolean(reservation)} onClose={onClose} fullWidth maxWidth="xs">
            <DialogTitle>{t('reservationsPage.table.description')}</DialogTitle>
            <DialogContent className="flex flex-col gap-2">
                {reservation && (
                    <>
                        <Typography variant="caption" color="text.secondary">
                            {reservation.date} · {reservation.start_time.slice(0, 5)} -{' '}
                            {reservation.end_time.slice(0, 5)}
                        </Typography>
                        <Typography variant="body1">
                            {reservation.description || '—'}
                        </Typography>
                    </>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>
                    {t('reservationsPage.cancelDialog.close')}
                </Button>
            </DialogActions>
        </Dialog>
    );
};
