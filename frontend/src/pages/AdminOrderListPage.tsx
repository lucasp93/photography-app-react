import React, { useState, useCallback, useEffect } from 'react';
import { ApiUrls } from '../utils/ApiUrls';
import type { Order } from '../interfaces/interfaces';
import { Table, Button, Form, Card, Row, Col } from 'react-bootstrap';
import api from '../services/api';
import { deleteOrder } from '../services/orderService';
import { downloadTableCsv } from '../services/utils';
import { PhotoListModal } from '../components/PhotoListModal';
import { PaginationBar } from '../components/PaginationBar';
import Alert from '@mui/material/Alert';
import { useTranslation } from 'react-i18next';
import { Download, Trash2 } from 'lucide-react';

export const OrderListPage: React.FC = () => {
    const { t } = useTranslation();
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [error, setError] = useState<string | null>(null);
    const [items, setItems] = useState<Order[]>([]);

    // 1. Pagination State
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [itemsPerPage, setItemsPerPage] = useState<number>(10);

    // Filter State
    const [filterOrderNumber, setFilterOrderNumber] = useState<string>('');
    const [filterClientName, setFilterClientName] = useState<string>('');
    const [filterClientEmail, setFilterClientEmail] = useState<string>('');
    const [filterStatus, setFilterStatus] = useState<string>('');

    const handleClearFilters = () => {
        setFilterOrderNumber('');
        setFilterClientName('');
        setFilterClientEmail('');
        setFilterStatus('');
        setCurrentPage(1);
    };

    // Get target items from db
    const fetchItems = useCallback(async () => {
        const url = `${ApiUrls.getOrders}`;
        try {
            const data = await api.apiGet<Order[]>(url);
            setItems(data);
            setStatus('success');
        } catch (err) {
            setItems([]);
            setStatus('error');
            setError('Failed to fetch items: ' + err);
        }
    }, []);

    // Delete Item Handler
    const handleDeleteItem = async (id: number) => {
        const response = await deleteOrder(id);

        if (response) {
            setStatus('success');
            setItems((prev) => {
                const updated = prev.filter((item) => item.id !== id);

                // Adjust current page if last item on current page was deleted
                const newTotalPages = Math.ceil(updated.length / itemsPerPage);
                if (currentPage > newTotalPages && newTotalPages > 0) {
                    setCurrentPage(newTotalPages);
                }
                return updated;
            });
        } else {
            setStatus('error');
            setError('Failed to delete item');
        }
    };

    useEffect(() => {
        fetchItems();
    }, [fetchItems]);

    // Filter items by Order Number, Client Name, and Email
    const filteredItems = items.filter((item) => {
        const matchesOrder = (item.order_number ?? '')
            .toLowerCase()
            .includes(filterOrderNumber.trim().toLowerCase());
        const matchesClient = (item.client_name ?? '')
            .toLowerCase()
            .includes(filterClientName.trim().toLowerCase());
        const matchesEmail = (item.client_email ?? '')
            .toLowerCase()
            .includes(filterClientEmail.trim().toLowerCase());
        const matchesStatus = (item.status ?? '')
            .toLowerCase()
            .includes(filterStatus.trim().toLowerCase());

        return matchesOrder && matchesClient && matchesEmail && matchesStatus;
    });

    // 2. Pagination Calculations
    const totalItems = filteredItems.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredItems.slice(indexOfFirstItem, indexOfLastItem);

    const handleItemsPerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setItemsPerPage(Number(e.target.value));
        setCurrentPage(1); // Reset to page 1 on limit change
    };

    if (status === 'loading') return <p>{t('items.loadingItems')}</p>;
    { error && <Alert severity="error">{error}</Alert> }

    return (
        <div className="container py-4">
            {/* React Bootstrap Table */}
            <Card className="shadow-sm">
                <Card.Header className="bg-white py-3">
                    <Row className="align-items-center mb-3">
                        <Col>
                            <h5 className="mb-0">{t('adminPage.orders')}</h5>
                        </Col>
                        {/* Items per page limit selector */}
                        <Col xs="auto" className="d-flex align-items-center gap-2">
                            <Button
                                variant="outline-secondary"
                                size="sm"
                                className="d-inline-flex align-items-center gap-1"
                                disabled={filteredItems.length === 0}
                                title={t('adminPage.action.downloadTitle')}
                                onClick={() =>
                                    downloadTableCsv(
                                        'orders.csv',
                                        [
                                            '#',
                                            t('adminPage.order'),
                                            t('adminPage.client'),
                                            t('loginPage.mail'),
                                            t('adminPage.contact'),
                                            t('adminPage.price'),
                                            t('adminPage.discount'),
                                            t('adminPage.status'),
                                            t('adminPage.photos'),
                                        ],
                                        filteredItems.map((item, idx) => [
                                            idx + 1,
                                            item.order_number ?? '',
                                            item.client_name ?? '',
                                            item.client_email ?? '',
                                            item.client_contact ?? '',
                                            item.price ?? '',
                                            item.discount_code ?? '',
                                            item.status ? t(`adminPage.statusOptions.${item.status}`, { defaultValue: item.status }) : '',
                                            item.photos?.map((p) => p.name).join('; ') ?? '',
                                        ])
                                    )
                                }
                            >
                                <Download size={15} />
                                <span>{t('adminPage.action.download')}</span>
                            </Button>
                            <Form.Label className="mb-0 text-muted small">{t('adminPage.showPerPage')}</Form.Label>
                            <Form.Select
                                size="sm"
                                value={itemsPerPage}
                                onChange={handleItemsPerPageChange}
                                style={{ width: '80px' }}
                            >
                                <option value={5}>5</option>
                                <option value={10}>10</option>
                                <option value={20}>20</option>
                            </Form.Select>
                        </Col>
                    </Row>

                    {/* Filter Inputs */}
                    <Row className="g-2 align-items-center">
                        <Col md={2}>
                            <Form.Control
                                size="sm"
                                type="text"
                                placeholder={t('adminPage.filter.orderNumber')}
                                value={filterOrderNumber}
                                onChange={(e) => {
                                    setFilterOrderNumber(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </Col>
                        <Col md={3}>
                            <Form.Control
                                size="sm"
                                type="text"
                                placeholder={t('adminPage.filter.clientName')}
                                value={filterClientName}
                                onChange={(e) => {
                                    setFilterClientName(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </Col>
                        <Col md={2}>
                            <Form.Select
                                size="sm"
                                name="status"
                                aria-label="Default select status"
                                value={filterStatus}
                                onChange={(e) => {
                                    setFilterStatus(e.target.value)
                                    setCurrentPage(1);
                                }}
                            >
                                <option value="">{t('adminPage.selectStatus')}</option>
                                <option value="pending">{t('adminPage.statusOptions.pending')}</option>
                                <option value="confirmed">{t('adminPage.statusOptions.confirmed')}</option>
                                <option value="canceled">{t('adminPage.statusOptions.canceled')}</option>
                                <option value="completed">{t('adminPage.statusOptions.completed')}</option>
                                <option value="delivered">{t('adminPage.statusOptions.delivered')}</option>
                            </Form.Select>
                        </Col>
                        <Col md={3}>
                            <Form.Control
                                size="sm"
                                type="text"
                                placeholder={t('adminPage.filter.email')}
                                value={filterClientEmail}
                                onChange={(e) => {
                                    setFilterClientEmail(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </Col>
                        <Col md={2}>
                            <Button
                                variant="secondary"
                                size="sm"
                                className="w-100"
                                onClick={handleClearFilters}
                                disabled={!filterOrderNumber && !filterClientName && !filterClientEmail && !filterStatus}
                            >
                                {t('adminPage.filter.clearFilters')}
                            </Button>
                        </Col>
                    </Row>
                </Card.Header>

                <Card.Body className="p-0 px-2 py-2">
                    <Table responsive striped bordered hover className="mb-0 align-middle">
                        <thead className="table-dark">
                            <tr>
                                <th>#</th>
                                <th>{t('adminPage.order')}</th>
                                <th>{t('adminPage.client')}</th>
                                <th>{t('loginPage.mail')}</th>
                                <th>{t('adminPage.contact')}</th>
                                <th>{t('adminPage.price')}</th>
                                <th>{t('adminPage.discount')}</th>
                                <th>{t('adminPage.status')}</th>
                                <th>{t('adminPage.photos')}</th>
                                {currentItems.length > 0 ?
                                    <th className="text-center" style={{ width: '72px' }}>
                                        {t('adminPage.action.title')}
                                    </th>
                                    : null
                                }
                            </tr>
                        </thead>
                        <tbody>
                            {filteredItems.length === 0 ? (
                                <tr key="noorders-1">
                                    <td colSpan={9} className="text-center text-muted py-4">
                                        {t('adminPage.table.noOrders')}
                                    </td>
                                </tr>
                            ) : (
                                currentItems.map((item, index) => (
                                    <tr key={item.order_number}>
                                        <td>{indexOfFirstItem + index + 1}</td>
                                        <td>{item.order_number ?? '—'}</td>
                                        <td>{item.client_name ?? '—'}</td>
                                        <td>{item.client_email ?? '—'}</td>
                                        <td>{item.client_contact ?? '—'}</td>
                                        <td>{item.price ?? '—'}</td>
                                        <td>{item.discount_code ?? '—'}</td>
                                        <td>{item.status ? t(`adminPage.statusOptions.${item.status}`, { defaultValue: item.status }) : '-'}</td>
                                        <td className="align-items-center">
                                            <Row className="align-items-center justify-content-center">
                                                <Col>
                                                    <PhotoListModal photos={item.photos} />
                                                </Col>
                                            </Row>
                                        </td>
                                        <td className="text-center">
                                            <Button
                                                variant="outline-danger"
                                                size="sm"
                                                className="d-inline-flex align-items-center justify-content-center p-1"
                                                onClick={() => handleDeleteItem(Number(item.id))}
                                                title={t('adminPage.action.deleteTitle')}
                                                aria-label={t('adminPage.action.delete')}
                                            >
                                                <Trash2 size={15} />
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </Table>
                </Card.Body>

                {/* Card Footer with Ellipsis Pagination */}
                {totalPages > 1 && (
                    <Card.Footer className="bg-white d-flex justify-content-between align-items-center py-3">
                        <PaginationBar
                            totalItems={totalItems}
                            itemsPerPage={itemsPerPage}
                            currentPage={currentPage}
                            onPageChange={setCurrentPage}
                        />
                    </Card.Footer>
                )}
            </Card>
        </div>
    );
};