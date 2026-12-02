import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Card, Form, Spinner } from 'react-bootstrap';
import { LineChart } from '@mui/x-charts/LineChart';
import Alert from '@mui/material/Alert';

import type { Order } from '../interfaces/interfaces';
import { Typography } from '@mui/material';

import { getOrders } from '../services/orderService';

const testSoldPhoto = [
    { name: 'tesphoto1', copies: 20, barValue: 20 },
    { name: 'testphoto2', copies: 50, barValue: 50 },
    { name: 'testphoto3', copies: 15, barValue: 15 },
    { name: 'testphoto4', copies: 120, barValue: 120 },
    { name: 'testphoto5', copies: 99, barValue: 99 },
];

export const StatisticsPage: React.FC = () => {
    const [orders, setOrders] = useState<Order[]>([]);
    const [errorMessage, setErrorMessage] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [totalSales, setTotalSales] = useState<number>(0);
    const [totalCanceled, setTotalCanceled] = useState<number>(0);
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
        const canceled = filteredOrders.filter((order) => order.status === 'canceled').length;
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
        setTotalCanceled(canceled);
        setTotalPending(pending);
        setTotalOrders(total);
        setTotalCustomers(customers);
        setTotalAverageSales(average);
    }, [filteredOrders]);

    const buildTimeSeriesDataset = useCallback(
        (targetOrders: Order[], aggregate: (bucketOrders: Order[]) => number) => {
            if (month) {
                const monthIndex = monthsArray.indexOf(month);
                const shortMonth = month.slice(0, 3);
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
                    label: m.slice(0, 3),
                    total: aggregate(monthOrders),
                };
            });
        },
        [month, year, currentYear]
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

    if (loading) return (
        <div className='flex min-h-screen items-center justify-center'>
            <Spinner animation="border" />
        </div>
    );
    console.log(topPhotosDataset)
    return (
        <div className="container-fluid py-4">
            <Typography variant="h4" className="mb-4">Statistics</Typography>
            {errorMessage && <Alert severity="error" className="mb-3">{errorMessage}</Alert>}
            <div className='mb-4 border rounded-sm'>
                <Card className='shadow-sm'>
                    <Card.Header className="bg-white py-3 d-flex flex-wrap align-items-center justify-content-center gap-3 gap-sm-4">
                        <div className="d-flex align-items-center gap-2">
                            <h5 className="mb-0">Month</h5>
                            <Form.Select
                                size="sm"
                                value={month}
                                onChange={handleMonthChange}
                                className="w-auto"
                                style={{ minWidth: '140px' }}
                            >
                                <option value="">Select Month</option>
                                {monthsArray.map((m) => (
                                    <option key={m} value={m}>{m}</option>
                                ))}
                            </Form.Select>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                            <h5 className="mb-0">Year</h5>
                            <Form.Select
                                size="sm"
                                value={year}
                                onChange={handleYearChange}
                                className="w-auto"
                                style={{ minWidth: '130px' }}
                            >
                                <option value="">Select Year</option>
                                {yearsArray.map((y) => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </Form.Select>
                        </div>
                    </Card.Header>
                </Card>
            </div>
            {filteredOrders.length === 0 ? (
                <div className="flex min-h-screen items-center justify-center w-full mx-auto">
                    <Alert severity='info'>No orders found</Alert>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 py-2">
                    {/* Left Column */}
                    <div className="min-w-0 flex flex-col gap-4 shadow-sm border solid rounded-lg p-3 bg-gray-200">
                        <Typography variant='subtitle1' className='mb-2 mt-3 font-bold!'>Orders</Typography>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Card>
                                <Card.Body>
                                    <Card.Title>Total</Card.Title>
                                    <Card.Text>{totalOrders}</Card.Text>
                                </Card.Body>
                            </Card>
                            <Card>
                                <Card.Body>
                                    <Card.Title>Canceled</Card.Title>
                                    <Card.Text>{totalCanceled}</Card.Text>
                                </Card.Body>
                            </Card>
                            <Card>
                                <Card.Body>
                                    <Card.Title>Pending</Card.Title>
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
                                series={[{ dataKey: 'total', label: `Total Orders: ${totalOrders}` }]}
                                height={300}
                            />
                        </Card>
                    </div>
                    {/* Right Column */}
                    <div className="min-w-0 flex flex-col gap-4 shadow-sm border solid rounded-lg p-3 bg-gray-200">
                        <Typography variant='subtitle1' className='mb-2 mt-3 font-bold!'>Sales</Typography>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Card>
                                <Card.Body>
                                    <Card.Title>Total</Card.Title>
                                    <Card.Text>{formatMoneyValue(totalSales)}</Card.Text>
                                </Card.Body>
                            </Card>
                            <Card>
                                <Card.Body>
                                    <Card.Title>Customers</Card.Title>
                                    <Card.Text>{totalCustomers}</Card.Text>
                                </Card.Body>
                            </Card>
                            <Card>
                                <Card.Body>
                                    <Card.Title>Average Sales</Card.Title>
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
                                        label: `Total Sales: ${formatMoneyValue(totalSales)}`,
                                        valueFormatter: (value: number | null) =>
                                            value !== null ? formatMoneyValue(value) : '',
                                    },
                                ]}
                                height={300}
                            />
                        </Card>
                        <Card className="p-3 overflow-hidden">
                            <Typography variant="subtitle1" className="mb-2 font-semibold">
                                Top Photos Sold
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
                                    No completed photo sales for this period.
                                </Typography>
                            )}
                        </Card>
                    </div>
                </div>
            )}
        </div>
    )
}