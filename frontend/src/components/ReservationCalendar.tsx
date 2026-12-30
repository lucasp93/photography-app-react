import React, { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ReservationType } from '../interfaces/interfaces';

interface ReservationCalendarProps {
    selectedDate: string;
    onSelectDate: (isoDate: string) => void;
    eventDates: string[];
    meetingDates: string[];
    reservationType: ReservationType;
    minDate: string;
    onMonthChange: (yearMonth: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toIsoDate = (year: number, monthIndex: number, day: number): string =>
    `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

const toYearMonth = (year: number, monthIndex: number): string =>
    `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

export const ReservationCalendar: React.FC<ReservationCalendarProps> = ({
    selectedDate,
    onSelectDate,
    eventDates,
    meetingDates,
    reservationType,
    minDate,
    onMonthChange,
}) => {
    const { t, i18n } = useTranslation();
    const initialParts = (selectedDate || minDate).split('-').map(Number);
    const [viewYear, setViewYear] = useState<number>(
        initialParts[0] || new Date().getFullYear()
    );
    const [viewMonth, setViewMonth] = useState<number>(
        (initialParts[1] || new Date().getMonth() + 1) - 1
    );

    const eventSet = useMemo(() => new Set(eventDates), [eventDates]);
    const meetingSet = useMemo(() => new Set(meetingDates), [meetingDates]);

    const firstDayWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const monthLabel = useMemo(() => {
        const locale = (i18n.resolvedLanguage ?? 'en').startsWith('es')
            ? 'es-ES'
            : 'en-US';
        return new Date(viewYear, viewMonth, 1).toLocaleDateString(locale, {
            month: 'long',
            year: 'numeric',
        });
    }, [viewYear, viewMonth, i18n.resolvedLanguage]);

    const changeMonth = (delta: number) => {
        const next = new Date(viewYear, viewMonth + delta, 1);
        setViewYear(next.getFullYear());
        setViewMonth(next.getMonth());
        onMonthChange(toYearMonth(next.getFullYear(), next.getMonth()));
    };

    const cells: Array<number | null> = [
        ...Array.from({ length: firstDayWeekday }, () => null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];

    return (
        <Box className="border border-neutral-300 rounded-lg p-3 bg-white">
            <Box className="flex items-center justify-between mb-2">
                <IconButton
                    size="small"
                    aria-label="Previous month"
                    onClick={() => changeMonth(-1)}
                >
                    <ChevronLeft size={18} />
                </IconButton>
                <Typography
                    variant="subtitle2"
                    className="font-semibold capitalize"
                >
                    {monthLabel}
                </Typography>
                <IconButton
                    size="small"
                    aria-label="Next month"
                    onClick={() => changeMonth(1)}
                >
                    <ChevronRight size={18} />
                </IconButton>
            </Box>

            <div className="grid grid-cols-7 gap-1 text-center mb-1">
                {WEEKDAYS.map((day) => (
                    <span
                        key={day}
                        className="text-xs font-medium text-neutral-500 py-1"
                    >
                        {day}
                    </span>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
                {cells.map((day, idx) => {
                    if (day === null) {
                        return <div key={`empty-${idx}`} />;
                    }

                    const iso = toIsoDate(viewYear, viewMonth, day);
                    const isPast = iso < minDate;
                    const isEventBooked = eventSet.has(iso);
                    const isMeetingBooked = meetingSet.has(iso);
                    const isSelected = iso === selectedDate;
                    const isDisabled =
                        isPast ||
                        isEventBooked ||
                        (reservationType === 'event' && isMeetingBooked);

                    let colorClasses =
                        'bg-neutral-50 text-neutral-800 hover:bg-neutral-200 border-transparent';
                    if (isEventBooked) {
                        colorClasses =
                            'bg-rose-500 text-white border-rose-600 cursor-not-allowed opacity-90';
                    } else if (isMeetingBooked) {
                        colorClasses =
                            reservationType === 'event'
                                ? 'bg-amber-300 text-neutral-900 border-amber-500 cursor-not-allowed opacity-75'
                                : 'bg-amber-300 text-neutral-900 border-amber-500 hover:bg-amber-400';
                    } else if (isPast) {
                        colorClasses =
                            'bg-neutral-100 text-neutral-400 border-transparent cursor-not-allowed';
                    }

                    if (isSelected && !isDisabled) {
                        colorClasses = isMeetingBooked
                            ? 'bg-amber-400 text-neutral-900 ring-2 ring-blue-600 border-blue-600 font-semibold'
                            : 'bg-blue-600 text-white border-blue-700 font-semibold';
                    }

                    const title = isEventBooked
                        ? t('reservationsPage.calendar.eventBooked')
                        : isMeetingBooked
                        ? t('reservationsPage.calendar.meetingBooked')
                        : iso;

                    return (
                        <button
                            key={iso}
                            type="button"
                            disabled={isDisabled}
                            title={title}
                            aria-label={title}
                            onClick={() => onSelectDate(iso)}
                            className={`h-9 w-full rounded-md border text-sm transition ${colorClasses}`}
                        >
                            {day}
                        </button>
                    );
                })}
            </div>

            <Box className="flex flex-wrap items-center justify-center gap-4 mt-3 pt-2 border-t border-neutral-200 text-xs text-neutral-600">
                <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-sm bg-rose-500" />
                    {t('reservationsPage.calendar.eventLegend')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded-sm bg-amber-300 border border-amber-500" />
                    {t('reservationsPage.calendar.meetingLegend')}
                </span>
            </Box>
        </Box>
    );
};
