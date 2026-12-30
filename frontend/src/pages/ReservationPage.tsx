import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { CalendarDays, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ALBUM_EVENT_TYPES } from '../constants/app.constant';
import { useAuth } from '../context/AuthContext';
import { useAppSettings } from '../hooks/useAppSettings';
import type {
    ReservationAvailability,
    ReservationMonthAvailability,
    ReservationType,
} from '../interfaces/interfaces';
import {
    createReservation,
    getMonthAvailability,
    getReservationAvailability,
} from '../services/reservationService';
import { ReservationCalendar } from '../components/ReservationCalendar';

const MAX_DESCRIPTION_LENGTH = 200;
const MEETING_SLOTS = [
    '10:00',
    '11:00',
    '12:00',
    '13:00',
    '14:00',
    '15:00',
    '16:00',
];

const getTodayIso = (): string => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export const ReservationPage: React.FC = () => {
    const { t } = useTranslation();
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const { getValue: getAlbumSetting } = useAppSettings('albums');

    const eventTypes = useMemo(() => {
        const configured = getAlbumSetting<string[]>('album_event_types', [
            ...ALBUM_EVENT_TYPES,
        ]);
        return Array.isArray(configured) && configured.length > 0
            ? configured
            : [...ALBUM_EVENT_TYPES];
    }, [getAlbumSetting]);

    const today = getTodayIso();
    const [reservationType, setReservationType] =
        useState<ReservationType>('meeting');
    const [eventType, setEventType] = useState<string>('');
    const [date, setDate] = useState<string>(today);
    const [visibleMonth, setVisibleMonth] = useState<string>(today.slice(0, 7));
    const [monthAvailability, setMonthAvailability] =
        useState<ReservationMonthAvailability>({
            month: today.slice(0, 7),
            event_dates: [],
            meeting_dates: [],
        });
    const [startTime, setStartTime] = useState<string>('');
    const [description, setDescription] = useState<string>('');
    const [availability, setAvailability] =
        useState<ReservationAvailability | null>(null);
    const [loadingAvailability, setLoadingAvailability] = useState<boolean>(false);
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        getMonthAvailability(visibleMonth)
            .then((data) => {
                if (active) {
                    setMonthAvailability(data);
                }
            })
            .catch(() => {
                if (active) {
                    setMonthAvailability({
                        month: visibleMonth,
                        event_dates: [],
                        meeting_dates: [],
                    });
                }
            });
        return () => {
            active = false;
        };
    }, [visibleMonth]);

    useEffect(() => {
        if (!date) {
            setAvailability(null);
            return;
        }
        let active = true;
        setLoadingAvailability(true);
        getReservationAvailability(date)
            .then((data) => {
                if (active) {
                    setAvailability(data);
                    if (
                        data.full_day_booked ||
                        (startTime && data.booked_hours.includes(startTime))
                    ) {
                        setStartTime('');
                    }
                }
            })
            .catch(() => {
                if (active) {
                    setAvailability(null);
                }
            })
            .finally(() => {
                if (active) {
                    setLoadingAvailability(false);
                }
            });
        return () => {
            active = false;
        };
    }, [date]);

    const hasAnyBooking = Boolean(
        availability &&
            (availability.full_day_booked || availability.booked_hours.length > 0)
    );
    const dayBlockedForEvent = reservationType === 'event' && hasAnyBooking;
    const dayBlockedForMeeting =
        reservationType === 'meeting' && Boolean(availability?.full_day_booked);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        setSuccessMessage(null);

        if (!isAuthenticated) {
            navigate('/login', { state: { from: '/reservations' } });
            return;
        }

        const trimmedDesc = description.trim();
        if (!date) {
            setErrorMessage(t('reservationsPage.dateRequired'));
            return;
        }
        if (!eventType) {
            setErrorMessage(t('adminPage.selectEvent'));
            return;
        }
        if (dayBlockedForEvent || dayBlockedForMeeting) {
            setErrorMessage(t('reservationsPage.dateUnavailable'));
            return;
        }
        if (reservationType === 'meeting' && !startTime) {
            setErrorMessage(t('reservationsPage.timeRequired'));
            return;
        }
        if (!trimmedDesc) {
            setErrorMessage(t('reservationsPage.descriptionRequired'));
            return;
        }

        setSubmitting(true);
        try {
            await createReservation({
                reservation_type: reservationType,
                event_type: eventType,
                date,
                start_time: reservationType === 'meeting' ? `${startTime}:00` : undefined,
                description: trimmedDesc,
            });
            setSuccessMessage(t('reservationsPage.createSuccess'));
            setDescription('');
            setStartTime('');
            const [updatedDay, updatedMonth] = await Promise.all([
                getReservationAvailability(date),
                getMonthAvailability(visibleMonth),
            ]);
            setAvailability(updatedDay);
            setMonthAvailability(updatedMonth);
        } catch (err) {
            console.error('Failed to create reservation:', err);
            setErrorMessage(t('reservationsPage.createError'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="container py-6 max-w-3xl">
            <Box className="text-center mb-6">
                <CalendarDays className="w-10 h-10 text-neutral-500 mx-auto mb-2" />
                <Typography variant="h4" component="h1" className="font-light">
                    {t('reservationsPage.title')}
                </Typography>
                <Typography variant="body2" color="text.secondary" className="mt-1">
                    {t('reservationsPage.subtitle')}
                </Typography>
            </Box>

            <Card variant="outlined" className="shadow-sm">
                <CardContent className="p-4 sm:p-6">
                    {successMessage && (
                        <Alert severity="success" className="mb-4">
                            {successMessage}
                        </Alert>
                    )}
                    {errorMessage && (
                        <Alert severity="error" className="mb-4">
                            {errorMessage}
                        </Alert>
                    )}
                    {!isAuthenticated && (
                        <Alert severity="info" className="mb-4">
                            {t('reservationsPage.loginHint')}
                        </Alert>
                    )}

                    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                        <Alert severity="info">
                            {t('reservationsPage.cancellationPolicy')}
                        </Alert>

                        <Box className="flex flex-col items-start">
                            <Typography variant="subtitle2" className="mb-2 font-semibold">
                                {t('reservationsPage.reservationTypeLabel')}
                            </Typography>
                            <ToggleButtonGroup
                                exclusive
                                size="small"
                                value={reservationType}
                                onChange={(_e, val: ReservationType | null) => {
                                    if (val) {
                                        setReservationType(val);
                                        setErrorMessage(null);
                                    }
                                }}
                            >
                                <ToggleButton value="meeting" sx={{ px: 3 }}>
                                    {t('reservationsPage.types.meetingShort')}
                                </ToggleButton>
                                <ToggleButton value="event" sx={{ px: 3 }}>
                                    {t('reservationsPage.types.eventShort')}
                                </ToggleButton>
                            </ToggleButtonGroup>
                        </Box>

                        <div className="flex flex-col gap-4">
                            <Box>
                                <Typography variant="subtitle2" className="mb-2 font-semibold">
                                    {t('reservationsPage.dateLabel')}
                                </Typography>
                                <ReservationCalendar
                                    selectedDate={date}
                                    onSelectDate={(iso) => {
                                        setDate(iso);
                                        setStartTime('');
                                        setErrorMessage(null);
                                    }}
                                    eventDates={monthAvailability.event_dates}
                                    meetingDates={monthAvailability.meeting_dates}
                                    reservationType={reservationType}
                                    minDate={today}
                                    onMonthChange={setVisibleMonth}
                                />
                            </Box>

                            <TextField
                                select
                                label={t('reservationsPage.eventTypeLabel')}
                                value={eventType}
                                onChange={(e) => setEventType(e.target.value)}
                                slotProps={{
                                    select: { displayEmpty: true },
                                    inputLabel: { shrink: true },
                                }}
                                size="small"
                                required
                                fullWidth
                            >
                                <MenuItem value="" disabled>
                                    {t('adminPage.selectEvent')}
                                </MenuItem>
                                {eventTypes.map((type) => (
                                    <MenuItem key={type} value={type}>
                                        {t(`events.${type}`, { defaultValue: type })}
                                    </MenuItem>
                                ))}
                            </TextField>
                        </div>

                        {loadingAvailability && (
                            <Typography variant="caption" color="text.secondary">
                                {t('reservationsPage.checkingAvailability')}
                            </Typography>
                        )}

                        {reservationType === 'event' ? (
                            dayBlockedForEvent ? (
                                <Alert severity="warning">
                                    {t('reservationsPage.eventDayUnavailable')}
                                </Alert>
                            ) : (
                                <Alert severity="info">
                                    {t('reservationsPage.eventHoursInfo')}
                                </Alert>
                            )
                        ) : dayBlockedForMeeting ? (
                            <Alert severity="warning">
                                {t('reservationsPage.fullDayBooked')}
                            </Alert>
                        ) : (
                            <Box>
                                <Typography
                                    variant="subtitle2"
                                    className="mb-2 font-semibold flex items-center gap-1.5"
                                >
                                    <Clock size={16} />
                                    {t('reservationsPage.selectTimeSlot')}
                                </Typography>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    {MEETING_SLOTS.map((slot) => {
                                        const isBooked = Boolean(
                                            availability?.booked_hours.includes(slot)
                                        );
                                        const endHour = `${Number(slot.slice(0, 2)) + 1}:00`;
                                        const isSelected = startTime === slot;

                                        return (
                                            <Button
                                                key={slot}
                                                type="button"
                                                variant={isSelected ? 'contained' : 'outlined'}
                                                disabled={isBooked}
                                                onClick={() => setStartTime(slot)}
                                                size="small"
                                            >
                                                {slot} - {endHour}
                                            </Button>
                                        );
                                    })}
                                </div>
                            </Box>
                        )}

                        <TextField
                            label={t('reservationsPage.descriptionLabel')}
                            value={description}
                            onChange={(e) =>
                                setDescription(
                                    e.target.value.slice(0, MAX_DESCRIPTION_LENGTH)
                                )
                            }
                            multiline
                            rows={3}
                            required
                            fullWidth
                            helperText={`${description.length} / ${MAX_DESCRIPTION_LENGTH}`}
                            slotProps={{
                                htmlInput: { maxLength: MAX_DESCRIPTION_LENGTH },
                            }}
                        />

                        <Box className="flex justify-center gap-3 mt-1">
                            <Button
                                type="button"
                                variant="text"
                                onClick={() => navigate('/contact')}
                            >
                                {t('reservationsPage.backToContact')}
                            </Button>
                            <Button
                                type="submit"
                                variant="contained"
                                disabled={
                                    submitting ||
                                    dayBlockedForEvent ||
                                    dayBlockedForMeeting
                                }
                            >
                                {submitting
                                    ? t('reservationsPage.submitting')
                                    : t('reservationsPage.submit')}
                            </Button>
                        </Box>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
};

export default ReservationPage;
