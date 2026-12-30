import React, { useCallback, useEffect, useState } from 'react';
import { Badge, Card, Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import Alert from '@mui/material/Alert';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { FileText, MessageSquareWarning, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Reservation } from '../interfaces/interfaces';
import {
    cancelReservation,
    getReservations,
} from '../services/reservationService';
import {
    CancellationReasonDialog,
    CancelReservationDialog,
    ReservationDescriptionDialog,
} from '../components/ReservationDialogs';

export const AdminReservationListPage: React.FC = () => {
    const { t } = useTranslation();
    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [filterStatus, setFilterStatus] = useState<string>('');
    const [filterType, setFilterType] = useState<string>('');
    const [cancellingItem, setCancellingItem] = useState<Reservation | null>(null);
    const [reasonItem, setReasonItem] = useState<Reservation | null>(null);
    const [descriptionItem, setDescriptionItem] = useState<Reservation | null>(null);

    const fetchReservations = useCallback(async () => {
        setLoading(true);
        setErrorMessage(null);
        try {
            const data = await getReservations();
            setReservations(data ?? []);
        } catch (err) {
            console.error('Failed to fetch reservations:', err);
            setErrorMessage(t('reservationsPage.loadError'));
        } finally {
            setLoading(false);
        }
    }, [t]);

    useEffect(() => {
        fetchReservations();
    }, [fetchReservations]);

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

    const filtered = reservations.filter((item) => {
        const matchesStatus = !filterStatus || item.status === filterStatus;
        const matchesType = !filterType || item.reservation_type === filterType;
        return matchesStatus && matchesType;
    });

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
                <Card.Header className="bg-white py-3">
                    <Row className="align-items-center g-2">
                        <Col md={4}>
                            <h5 className="mb-0">{t('reservationsPage.adminTitle')}</h5>
                        </Col>
                        <Col md={4}>
                            <Form.Select
                                size="sm"
                                value={filterType}
                                onChange={(e) => setFilterType(e.target.value)}
                            >
                                <option value="">{t('reservationsPage.allTypes')}</option>
                                <option value="meeting">
                                    {t('reservationsPage.types.meetingShort')}
                                </option>
                                <option value="event">
                                    {t('reservationsPage.types.eventShort')}
                                </option>
                            </Form.Select>
                        </Col>
                        <Col md={4}>
                            <Form.Select
                                size="sm"
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                            >
                                <option value="">{t('reservationsPage.allStatuses')}</option>
                                <option value="confirmed">
                                    {t('reservationsPage.status.confirmed')}
                                </option>
                                <option value="cancelled">
                                    {t('reservationsPage.status.cancelled')}
                                </option>
                            </Form.Select>
                        </Col>
                    </Row>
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
                                    <th>{t('reservationsPage.table.client')}</th>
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
                                {filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="text-center text-muted py-4">
                                            {t('reservationsPage.noReservations')}
                                        </td>
                                    </tr>
                                ) : (
                                    filtered.map((item) => (
                                        <tr key={item.id}>
                                            <td>
                                                <div className="fw-medium">{item.user_name}</div>
                                                <div className="small text-muted">
                                                    {item.user_email}
                                                </div>
                                            </td>
                                            <td className="text-capitalize">
                                                {t(`reservationsPage.types.${item.reservation_type}Short`)}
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
                                                    title={t('reservationsPage.table.description')}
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
                                                    {t(`reservationsPage.status.${item.status}`)}
                                                </Badge>
                                            </td>
                                            <td className="text-center">
                                                {item.status === 'confirmed' ? (
                                                    <Tooltip
                                                        title={t('reservationsPage.cancelButton')}
                                                    >
                                                        <IconButton
                                                            size="small"
                                                            color="error"
                                                            aria-label={t(
                                                                'reservationsPage.cancelButton'
                                                            )}
                                                            onClick={() =>
                                                                setCancellingItem(item)
                                                            }
                                                        >
                                                            <XCircle size={18} />
                                                        </IconButton>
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
                                                            onClick={() => setReasonItem(item)}
                                                        >
                                                            <MessageSquareWarning size={18} />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                            </td>
                                        </tr>
                                    ))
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

export default AdminReservationListPage;
