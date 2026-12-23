import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Card, Form, Spinner } from 'react-bootstrap';
import { LineChart } from '@mui/x-charts/LineChart';
import { PieChart } from '@mui/x-charts/PieChart';
import { useDrawingArea } from '@mui/x-charts/hooks';
import { styled } from '@mui/material/styles';
import type { Theme } from '@mui/material/styles';

import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';

import type { Order } from '../interfaces/interfaces';
import { Typography } from '@mui/material';

import { getOrders } from '../services/orderService';
import { OrderStatusArray } from '../constants/app.constant';
import { useAppSettings } from '../hooks/useAppSettings';
import { useTranslation } from 'react-i18next';

// Pie chart settings and styling
const STATUS_COLORS: Record<string, string> = {
    pending: '#FFBB28',
    confirmed: '#1976D2',
    cancelled: '#EF4444',
    completed: '#22C55E',
    delivered: '#00C49F',
};

const settings = {
    margin: { right: 5 },
    width: 240,
    height: 220,
};

const StyledText = styled('text')(({ theme }: { theme: Theme }) => ({
    fill: theme.palette.text.primary,
    textAnchor: 'middle',
    dominantBaseline: 'central',
    fontSize: 20,
}));

interface PieCenterLabelProps {
    total: number;
}

function PieCenterLabel({ total }: PieCenterLabelProps): React.ReactElement {
    const { t } = useTranslation();
    const { width, height, left, top } = useDrawingArea();
    const centerX = left + width / 2;
    const centerY = top + height / 2;
    return (
        <StyledText x={centerX} y={centerY}>
            <tspan x={centerX} dy="-0.35em" fontSize={24} fontWeight={700}>
                {total}
            </tspan>
            <tspan x={centerX} dy="1.3em" fontSize={13} fill="#6b7280">
                {t('statistics.orders')}
            </tspan>
        </StyledText>
    );
}

export const StatisticsPage: React.FC = () => {
    const { t } = useTranslation();
    const { getValue: getOrderSetting } = useAppSettings('orders');
    const orderStatuses = useMemo(() => {
        const configured = getOrderSetting<string[]>('order_statuses', OrderStatusArray);
        return Array.isArray(configured) && configured.length > 0
            ? configured
            : OrderStatusArray;
    }, [getOrderSetting]);
    const [orders, setOrders] = useState<Order[]>([]);
    const [errorMessage, setErrorMessage] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [totalSales, setTotalSales] = useState<number>(0);
    const [totalCancelled, setTotalCancelled] = useState<number>(0);
    const [totalOrders, setTotalOrders] = useState<number>(0);
    const [totalCustomers, setTotalCustomers] = useState<number>(0);
    const [totalAverageSales, setTotalAverageSales] = useState<number>(0);
    const [totalPending, setTotalPending] = useState<number>(0);
    const currentYear = new Date().getFullYear();
    const monthsArray = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const yearsArray = useMemo(() => {
        const orderYears = orders
            .map((order) => new Date(order.created_at).getFullYear())
            .filter((y) => !Number.isNaN(y));

        const minYear = orderYears.length > 0 ? Math.min(...orderYears) : currentYear;
        const maxYear = Math.max(currentYear, ...orderYears);

        return Array.from(
            { length: maxYear - minYear + 1 },
            (_, index) => minYear + index
        );
    }, [orders, currentYear]);
    const [month, setMonth] = useState<string>("");
    const [year, setYear] = useState<string>(currentYear.toString());

    const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setMonth(e.target.value.toString());
    };

    const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setYear(e.target.value.toString());
    };

    const fetchOrders = useCallback(async () => {
        setLoading(true);
        try {
            const result = await getOrders();
            if (result) {
                setOrders(result);
            }
            return orders;
        } catch (error) {
            console.log(error);
            setErrorMessage("Error to fetch orders: " + error);
        } finally {
            setLoading(false);
        }
    }, []);

    const formatMoneyValue = (value: number) => {
        if (value >= 1000000) {
            return `$${(value / 1000000).toFixed(2)}M`;
        } else if (value >= 1000) {
            return `$${(value / 1000).toFixed(2)}K`;
        } else {
            return `$${value.toFixed(2)}`;
        }
    }

    const filteredOrders = useMemo(() => {
        return orders.filter((order) => {
            const date = new Date(order.created_at);
            if (Number.isNaN(date.getTime())) return false;

            const matchesYear = !year || date.getFullYear() === Number(year);
            const matchesMonth = !month || monthsArray[date.getMonth()] === month;

            return matchesYear && matchesMonth;
        });
    }, [orders, month, year]);

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    useEffect(() => {
        const cancelled = filteredOrders.filter((order) => order.status === 'cancelled').length;
        const pending = filteredOrders.filter((order) => order.status === 'pending').length;
        const totalSales = filteredOrders
            .filter((order) => order.status === 'completed')
            .reduce((total, order) => total + Number(order.price), 0);
        const total = filteredOrders.length;
        const customers = new Set(
            filteredOrders.map((order) => order.client_email?.trim().toLowerCase()).filter(Boolean)
        ).size;
        const average = customers > 0 ? totalSales / customers : 0;
        setTotalSales(totalSales);
        setTotalCancelled(cancelled);
        setTotalPending(pending);
        setTotalOrders(total);
        setTotalCustomers(customers);
        setTotalAverageSales(average);
    }, [filteredOrders]);

    const buildTimeSeriesDataset = useCallback(
        (targetOrders: Order[], aggregate: (bucketOrders: Order[]) => number) => {
            if (month) {
                const monthIndex = monthsArray.indexOf(month);
                const shortMonth = t(`statistics.months.${month.toLowerCase()}`, { defaultValue: month }).slice(0, 3);
                const targetYear = year ? Number(year) : currentYear;
                const daysInMonth =
                    monthIndex >= 0 ? new Date(targetYear, monthIndex + 1, 0).getDate() : 31;

                return Array.from({ length: daysInMonth }, (_, index) => {
                    const day = index + 1;
                    const dayOrders = targetOrders.filter(
                        (order) => new Date(order.created_at).getDate() === day
                    );
                    return {
                        label: `${day} ${shortMonth}`,
                        total: aggregate(dayOrders),
                    };
                });
            }

            return monthsArray.map((m) => {
                const monthOrders = targetOrders.filter((order) => {
                    const orderDate = new Date(order.created_at);
                    return (
                        (!year || orderDate.getFullYear() === Number(year)) &&
                        monthsArray[orderDate.getMonth()] === m
                    );
                });
                return {
                    label: t(`statistics.months.${m.toLowerCase()}`, { defaultValue: m }).slice(0, 3),
                    total: aggregate(monthOrders),
                };
            });
        },
        [month, year, currentYear, t]
    );

    // Total orders chart dataset
    const totalOrdersDataset = useMemo(
        () => buildTimeSeriesDataset(filteredOrders, (list) => list.length),
        [buildTimeSeriesDataset, filteredOrders]
    );

    // Top photos chart dataset
    const TOP_PHOTOS_MAX = 100;
    const topPhotosDataset = useMemo(() => {
        const counts = new Map<string, { name: string; copies: number }>();

        filteredOrders
            .filter((order) => order.status === 'completed')
            .forEach((order) => {
                order.photos.forEach((photo) => {
                    const key = String(photo.id ?? photo.name);
                    const existing = counts.get(key);
                    if (existing) {
                        existing.copies += 1;
                    } else {
                        counts.set(key, { name: photo.name, copies: 1 });
                    }
                });
            });

        return Array.from(counts.values())
            .sort((a, b) => b.copies - a.copies)
            .slice(0, 5)
            .map((item) => ({
                ...item,
                barValue: Math.min(item.copies, TOP_PHOTOS_MAX),
            }));
    }, [filteredOrders]);

    // Total sales chart dataset
    const totalSalesDataset = useMemo(
        () =>
            buildTimeSeriesDataset(
                filteredOrders.filter((order) => order.status === 'completed'),
                (list) => list.reduce((sum, order) => sum + Number(order.price), 0)
            ),
        [buildTimeSeriesDataset, filteredOrders]
    );

    // Status pie chart dataset
    const statusPieDataset = useMemo(
        () =>
            orderStatuses.map((status) => {
                const count = filteredOrders.filter((order) => order.status === status).length;
                return {
                    id: status,
                    label: t(`adminPage.statusOptions.${status}`, {
                        defaultValue: status.charAt(0).toUpperCase() + status.slice(1),
                    }),
                    value: count,
                    color: STATUS_COLORS[status] ?? '#9CA3AF',
                };
            }).filter((item) => item.value > 0),
        [filteredOrders, orderStatuses, t]
    );

    if (loading) return (
        <div className='flex min-h-screen items-center justify-center'>
            <Spinner animation="border" />
        </div>
    );
    return (
        <div className="container-fluid py-4">
            <Typography variant="h4" className="mb-4">{t('statistics.title')}</Typography>
            {errorMessage && <Alert severity="error" className="mb-3">{errorMessage}</Alert>}
            <div className='mb-4 border rounded-sm'>
                <Card className='shadow-sm'>
                    <Card.Header className="bg-white py-3 d-flex flex-wrap align-items-center justify-content-center gap-3 gap-sm-4">
                        <div className="d-flex align-items-center gap-2">
                            <h5 className="mb-0">{t('statistics.month')}</h5>
                            <Form.Select
                                size="sm"
                                value={month}
                                onChange={handleMonthChange}
                                className="w-auto"
                                style={{ minWidth: '140px' }}
                            >
                                <option value="">{t('statistics.selectMonth')}</option>
                                {monthsArray.map((m) => (
                                    <option key={m} value={m}>
                                        {t(`statistics.months.${m.toLowerCase()}`, { defaultValue: m })}
                                    </option>
                                ))}
                            </Form.Select>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                            <h5 className="mb-0">{t('statistics.year')}</h5>
                            <Form.Select
                                size="sm"
                                value={year}
                                onChange={handleYearChange}
                                className="w-auto"
                                style={{ minWidth: '130px' }}
                            >
                                <option value="">{t('statistics.selectYear')}</option>
                                {yearsArray.map((y) => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </Form.Select>
                        </div>
                    </Card.Header>
                </Card>
            </div>
            {filteredOrders.length === 0 ? (
                <div className="flex items-center justify-center w-full mx-auto">
                    <Alert severity='info'>{t('statistics.noOrders')}</Alert>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 py-2">
                    {/* Left Column */}
                    <div className="min-w-0 flex flex-col gap-4 shadow-sm border solid rounded-lg p-3 bg-gray-100">
                        <Typography variant='subtitle1' className='mb-2 mt-3 font-bold!'>{t('statistics.orders')}</Typography>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Card>
                                <Card.Body>
                                    <Card.Title>{t('statistics.total')}</Card.Title>
                                    <Card.Text>{totalOrders}</Card.Text>
                                </Card.Body>
                            </Card>
                            <Card>
                                <Card.Body>
                                    <Card.Title>{t('statistics.cancelled')}</Card.Title>
                                    <Card.Text>{totalCancelled}</Card.Text>
                                </Card.Body>
                            </Card>
                            <Card>
                                <Card.Body>
                                    <Card.Title>{t('statistics.pending')}</Card.Title>
                                    <Card.Text>{totalPending}</Card.Text>
                                </Card.Body>
                            </Card>
                        </div>
                        <Card className="p-3 overflow-hidden">
                            <LineChart
                                dataset={totalOrdersDataset}
                                xAxis={[
                                    {
                                        scaleType: 'point',
                                        dataKey: 'label',
                                    },
                                ]}
                                yAxis={[
                                    {
                                        width: 40,
                                        tickMinStep: 1,
                                    },
                                ]}
                                series={[{ dataKey: 'total', label: `${t('statistics.totalOrdersLabel')}: ${totalOrders}` }]}
                                height={300}
                            />
                        </Card>
                        <Card className="p-3 overflow-hidden">
                            <Stack>
                                <Typography variant="subtitle1" className="mb-2 font-semibold">
                                    {t('statistics.statusBreakdown')}
                                </Typography>
                                {statusPieDataset.length > 0 ? (
                                    <PieChart
                                        series={[
                                            {
                                                innerRadius: 55,
                                                outerRadius: 95,
                                                data: statusPieDataset,
                                                valueFormatter: (item) =>
                                                    totalOrders > 0
                                                        ? `${item.value} (${Math.round((item.value / totalOrders) * 100)}%)`
                                                        : String(item.value),
                                            },
                                        ]}
                                        {...settings}
                                    >
                                        <PieCenterLabel total={totalOrders} />
                                    </PieChart>
                                ) : (
                                    <Typography variant="body2" className="py-8 text-center text-gray-500">
                                        {t('statistics.noOrdersPeriod')}
                                    </Typography>
                                )}
                            </Stack>
                        </Card>
                    </div>
                    {/* Right Column */}
                    <div className="min-w-0 flex flex-col gap-4 shadow-sm border solid rounded-lg p-3 bg-gray-100">
                        <Typography variant='subtitle1' className='mb-2 mt-3 font-bold!'>{t('statistics.sales')}</Typography>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Card>
                                <Card.Body>
                                    <Card.Title>{t('statistics.total')}</Card.Title>
                                    <Card.Text>{formatMoneyValue(totalSales)}</Card.Text>
                                </Card.Body>
                            </Card>
                            <Card>
                                <Card.Body>
                                    <Card.Title>{t('statistics.customers')}</Card.Title>
                                    <Card.Text>{totalCustomers}</Card.Text>
                                </Card.Body>
                            </Card>
                            <Card>
                                <Card.Body>
                                    <Card.Title>{t('statistics.averageSales')}</Card.Title>
                                    <Card.Text>{formatMoneyValue(totalAverageSales)}</Card.Text>
                                </Card.Body>
                            </Card>
                        </div>
                        <Card className="p-3 overflow-hidden">
                            <LineChart
                                dataset={totalSalesDataset}
                                xAxis={[
                                    {
                                        scaleType: 'point',
                                        dataKey: 'label',
                                    },
                                ]}
                                yAxis={[
                                    {
                                        width: 75,
                                        valueFormatter: (value: number | null) =>
                                            value !== null ? formatMoneyValue(value) : '',
                                    },
                                ]}
                                series={[
                                    {
                                        dataKey: 'total',
                                        label: `${t('statistics.totalSalesLabel')}: ${formatMoneyValue(totalSales)}`,
                                        valueFormatter: (value: number | null) =>
                                            value !== null ? formatMoneyValue(value) : '',
                                    },
                                ]}
                                height={300}
                            />
                        </Card>
                        <Card className="p-3 overflow-hidden">
                            <Typography variant="subtitle1" className="mb-2 font-semibold">
                                {t('statistics.topPhotosSold')}
                            </Typography>
                            {topPhotosDataset.length > 0 ? (
                                <div className="space-y-4 py-2">
                                    {topPhotosDataset.map((photo) => {
                                        const percentage = Math.min((photo.copies / TOP_PHOTOS_MAX) * 100, 100);
                                        const displayCount =
                                            photo.copies > TOP_PHOTOS_MAX ? `${TOP_PHOTOS_MAX}+` : photo.copies;

                                        return (
                                            <div key={photo.name} className="space-y-1">
                                                <div className="flex items-center justify-between text-sm">
                                                    <span className="truncate font-medium text-gray-800">
                                                        {photo.name}
                                                    </span>
                                                    <span className="ml-2 shrink-0 font-semibold text-gray-700">
                                                        {displayCount}
                                                    </span>
                                                </div>
                                                <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200">
                                                    <div
                                                        className="h-full rounded-full bg-[#1976D2] transition-all duration-300"
                                                        style={{ width: `${percentage}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <Typography variant="body2" className="py-8 text-center text-gray-500">
                                    {t('statistics.noCompletedSales')}
                                </Typography>
                            )}
                        </Card>
                    </div>
                </div>
            )}
        </div>
    )
}