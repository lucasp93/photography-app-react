import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Spinner, Table } from 'react-bootstrap';
import Alert from '@mui/material/Alert';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { FileText, MessageSquareWarning, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Reservation } from '../interfaces/interfaces';
import {
    cancelReservation,
    getMyReservations,
} from '../services/reservationService';
import {
    CancellationReasonDialog,
    CancelReservationDialog,
    ReservationDescriptionDialog,
} from '../components/ReservationDialogs';

const canUserCancel = (dateStr: string): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(`${dateStr}T00:00:00`);
    const diffDays = (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 7;
};

export const UserReservationListPage: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [cancellingItem, setCancellingItem] = useState<Reservation | null>(null);
    const [reasonItem, setReasonItem] = useState<Reservation | null>(null);
    const [descriptionItem, setDescriptionItem] = useState<Reservation | null>(null);

    const fetchMine = useCallback(async () => {
        setLoading(true);
        setErrorMessage(null);
        try {
            const data = await getMyReservations();
            setReservations(data ?? []);
        } catch (err) {
            console.error('Failed to load reservations:', err);
            setErrorMessage(t('reservationsPage.loadError'));
        } finally {
            setLoading(false);
        }
    }, [t]);

    useEffect(() => {
        fetchMine();
    }, [fetchMine]);

    const handleCancelConfirm = async (
        reservation: Reservation,
        reason: string
    ) => {
        const updated = await cancelReservation(reservation.id, reason);
        setReservations((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item))
        );
        setSuccessMessage(t('reservationsPage.cancelSuccess'));
    };

    return (
        <div className="container py-4">
            {successMessage && (
                <Alert
                    severity="success"
                    className="mb-3"
                    onClose={() => setSuccessMessage(null)}
                >
                    {successMessage}
                </Alert>
            )}
            {errorMessage && (
                <Alert severity="error" className="mb-3">
                    {errorMessage}
                </Alert>
            )}

            <Card className="shadow-sm">
                <Card.Header className="bg-white py-3 d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">{t('reservationsPage.myTitle')}</h5>
                    <Button size="sm" onClick={() => navigate('/reservations')}>
                        {t('contact.reservationBanner.button')}
                    </Button>
                </Card.Header>

                <Card.Body className="p-2">
                    {loading ? (
                        <div className="text-center py-4">
                            <Spinner animation="border" size="sm" />
                        </div>
                    ) : (
                        <Table responsive striped bordered hover className="mb-0 align-middle">
                            <thead className="table-dark">
                                <tr>
                                    <th>{t('reservationsPage.table.type')}</th>
                                    <th>{t('reservationsPage.table.eventType')}</th>
                                    <th>{t('reservationsPage.table.date')}</th>
                                    <th>{t('reservationsPage.table.time')}</th>
                                    <th>{t('reservationsPage.table.description')}</th>
                                    <th>{t('reservationsPage.table.status')}</th>
                                    <th className="text-center">
                                        {t('adminPage.action.title')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {reservations.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="text-center text-muted py-4">
                                            {t('reservationsPage.noReservations')}
                                        </td>
                                    </tr>
                                ) : (
                                    reservations.map((item) => {
                                        const cancellable =
                                            item.status === 'confirmed' &&
                                            canUserCancel(item.date);

                                        return (
                                            <tr key={item.id}>
                                                <td className="text-capitalize">
                                                    {t(
                                                        `reservationsPage.types.${item.reservation_type}Short`
                                                    )}
                                                </td>
                                                <td className="text-capitalize">
                                                    {t(`events.${item.event_type}`, {
                                                        defaultValue: item.event_type,
                                                    })}
                                                </td>
                                                <td>{item.date}</td>
                                                <td>
                                                    {item.start_time.slice(0, 5)} -{' '}
                                                    {item.end_time.slice(0, 5)}
                                                </td>
                                                <td className="text-center">
                                                    <Tooltip
                                                        title={t(
                                                            'reservationsPage.table.description'
                                                        )}
                                                    >
                                                        <IconButton
                                                            size="small"
                                                            color="primary"
                                                            aria-label={t(
                                                                'reservationsPage.table.description'
                                                            )}
                                                            onClick={() =>
                                                                setDescriptionItem(item)
                                                            }
                                                        >
                                                            <FileText size={18} />
                                                        </IconButton>
                                                    </Tooltip>
                                                </td>
                                                <td>
                                                    <Badge
                                                        bg={
                                                            item.status === 'confirmed'
                                                                ? 'success'
                                                                : 'danger'
                                                        }
                                                    >
                                                        {t(
                                                            `reservationsPage.status.${item.status}`
                                                        )}
                                                    </Badge>
                                                </td>
                                                <td className="text-center">
                                                    {item.status === 'confirmed' ? (
                                                        <Tooltip
                                                            title={
                                                                cancellable
                                                                    ? t(
                                                                          'reservationsPage.cancelButton'
                                                                      )
                                                                    : t(
                                                                          'reservationsPage.weekNoticeTooltip'
                                                                      )
                                                            }
                                                        >
                                                            <span>
                                                                <IconButton
                                                                    size="small"
                                                                    color="error"
                                                                    disabled={!cancellable}
                                                                    aria-label={t(
                                                                        'reservationsPage.cancelButton'
                                                                    )}
                                                                    onClick={() =>
                                                                        setCancellingItem(item)
                                                                    }
                                                                >
                                                                    <XCircle size={18} />
                                                                </IconButton>
                                                            </span>
                                                        </Tooltip>
                                                    ) : (
                                                        <Tooltip
                                                            title={t(
                                                                'reservationsPage.reasonDialog.title'
                                                            )}
                                                        >
                                                            <IconButton
                                                                size="small"
                                                                color="warning"
                                                                aria-label={t(
                                                                    'reservationsPage.reasonDialog.title'
                                                                )}
                                                                onClick={() =>
                                                                    setReasonItem(item)
                                                                }
                                                            >
                                                                <MessageSquareWarning
                                                                    size={18}
                                                                />
                                                            </IconButton>
                                                        </Tooltip>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </Table>
                    )}
                </Card.Body>
            </Card>

            <CancelReservationDialog
                reservation={cancellingItem}
                onClose={() => setCancellingItem(null)}
                onConfirm={handleCancelConfirm}
            />
            <CancellationReasonDialog
                reservation={reasonItem}
                onClose={() => setReasonItem(null)}
            />
            <ReservationDescriptionDialog
                reservation={descriptionItem}
                onClose={() => setDescriptionItem(null)}
            />
        </div>
    );
};

export default UserReservationListPage;
