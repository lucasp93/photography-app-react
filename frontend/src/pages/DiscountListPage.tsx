import React, { useCallback, useEffect, useState } from 'react';
import {
    Badge,
    Button,
    Card,
    Col,
    Form,
    InputGroup,
    Row,
    Spinner,
    Table,
} from 'react-bootstrap';
import Alert from '@mui/material/Alert';
import { useTranslation } from 'react-i18next';
import { Download, Mail, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import api from '../services/api';
import { ApiUrls } from '../utils/ApiUrls';
import type { Discount } from '../interfaces/interfaces';
import {
    createDiscount,
    deleteDiscount,
    generateDiscountCode,
    updateDiscount,
} from '../services/discountService';
import { downloadTableCsv } from '../services/utils';
import { PaginationBar } from '../components/PaginationBar';
import { SendDiscountDialog } from '../components/SendDiscountDialog';

export const DiscountListPage: React.FC = () => {
    const { t } = useTranslation();
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [error, setError] = useState<string | null>(null);
    const [successBanner, setSuccessBanner] = useState<string | null>(null);
    const [items, setItems] = useState<Discount[]>([]);
    const [sendDialogOpen, setSendDialogOpen] = useState<boolean>(false);

    // Pagination state
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [itemsPerPage, setItemsPerPage] = useState<number>(10);

    // Filter state
    const [filterCode, setFilterCode] = useState<string>('');
    const [filterStatus, setFilterStatus] = useState<string>('');

    // Create / Update form state
    const [action, setAction] = useState<'create' | 'update'>('create');
    const [loading, setLoading] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [editId, setEditId] = useState<number>(0);
    const [code, setCode] = useState<string>('');
    const [percentage, setPercentage] = useState<number>(15);
    const [maxUses, setMaxUses] = useState<number>(1);
    const [usesLeft, setUsesLeft] = useState<number>(1);
    const [expiresAt, setExpiresAt] = useState<string>('');

    const fetchItems = useCallback(async () => {
        try {
            const data = await api.apiGet<Discount[]>(ApiUrls.discounts);
            setItems(data);
            setStatus('success');
        } catch (err) {
            setItems([]);
            setStatus('error');
            setError('Failed to fetch discounts: ' + err);
        }
    }, []);

    useEffect(() => {
        fetchItems();
    }, [fetchItems]);

    const handleClearForm = () => {
        setEditId(0);
        setCode('');
        setPercentage(15);
        setMaxUses(1);
        setUsesLeft(1);
        setExpiresAt('');
        setAction('create');
    };

    const handleGenerateCode = () => {
        setErrorMessage(null);
        const existingCodes = items.map((item) => item.code);
        setCode(generateDiscountCode(percentage, existingCodes));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        const trimmedCode = code.trim().toUpperCase();
        if (!trimmedCode) return;

        // Verify the code does not already exist
        const duplicateExists = items.some(
            (item) =>
                item.code.trim().toUpperCase() === trimmedCode &&
                (action === 'create' || Number(item.id) !== editId),
        );
        if (duplicateExists) {
            setErrorMessage(t('adminPage.duplicateCodeError'));
            return;
        }

        const clampedUsesLeft = Math.min(Math.max(0, usesLeft), maxUses);

        setLoading(true);
        const payload = {
            id: editId || undefined,
            code: trimmedCode,
            percentage,
            max_uses: maxUses,
            uses_left: clampedUsesLeft,
            expires_at: expiresAt || null,
        };

        const response =
            action === 'create'
                ? await createDiscount(payload)
                : await updateDiscount(payload);

        if (response) {
            await fetchItems();
            setStatus('success');
            handleClearForm();
        } else {
            setStatus('error');
            setErrorMessage(
                action === 'create'
                    ? 'Failed to create discount'
                    : 'Failed to update discount',
            );
        }
        setLoading(false);
    };

    const handleEditItem = (item: Discount) => {
        setErrorMessage(null);
        setEditId(Number(item.id));
        setCode(item.code);
        setPercentage(item.percentage);
        setMaxUses(item.max_uses);
        setUsesLeft(item.uses_left);
        setExpiresAt(item.expires_at ?? '');
        setAction('update');
    };

    const handleDeleteItem = async (id: number) => {
        const ok = await deleteDiscount(id);
        if (ok) {
            setStatus('success');
            setItems((prev) => {
                const updated = prev.filter((item) => Number(item.id) !== id);
                const newTotalPages = Math.ceil(updated.length / itemsPerPage);
                if (currentPage > newTotalPages && newTotalPages > 0) {
                    setCurrentPage(newTotalPages);
                }
                return updated;
            });
        } else {
            setStatus('error');
            setError('Failed to delete discount');
        }
    };

    const handleClearFilters = () => {
        setFilterCode('');
        setFilterStatus('');
        setCurrentPage(1);
    };

    const filteredItems = items.filter((item) => {
        const matchesCode = (item.code ?? '')
            .toLowerCase()
            .includes(filterCode.trim().toLowerCase());
        const effectiveStatus = item.is_expired ? 'expired' : item.status;
        const matchesStatus = !filterStatus || effectiveStatus === filterStatus;
        return matchesCode && matchesStatus;
    });

    const totalItems = filteredItems.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredItems.slice(indexOfFirstItem, indexOfLastItem);

    const handleItemsPerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setItemsPerPage(Number(e.target.value));
        setCurrentPage(1);
    };

    const todayIso = new Date().toISOString().split('T')[0];

    if (status === 'loading') return <p>{t('items.loadingItems')}</p>;

    return (
        <div className="container py-4">
            {error && (
                <Alert severity="error" className="mb-3" onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}
            {successBanner && (
                <Alert
                    severity="success"
                    className="mb-3"
                    onClose={() => setSuccessBanner(null)}
                >
                    {successBanner}
                </Alert>
            )}

            <Card className="shadow-sm mb-4">
                <Card.Body>
                    <Card.Title className="mb-3">
                        {action === 'create'
                            ? t('adminPage.addNewDiscount')
                            : t('adminPage.updateDiscount')}
                    </Card.Title>
                    {errorMessage && (
                        <Alert severity="error" className="mb-3">
                            {errorMessage}
                        </Alert>
                    )}
                    <Form onSubmit={handleSubmit}>
                        <Row className="g-3 align-items-end">
                            <Col md={3}>
                                <Form.Group controlId="discountCode">
                                    <Form.Label>{t('adminPage.code')}</Form.Label>
                                    <InputGroup>
                                        <Form.Control
                                            type="text"
                                            placeholder={t('adminPage.placeholders.discountCode')}
                                            value={code}
                                            onChange={(e) => {
                                                setCode(e.target.value.toUpperCase());
                                                setErrorMessage(null);
                                            }}
                                            required
                                        />
                                        <Button
                                            variant="outline-secondary"
                                            type="button"
                                            onClick={handleGenerateCode}
                                            title={t('adminPage.generateCode')}
                                            aria-label={t('adminPage.generateCode')}
                                            className="d-inline-flex align-items-center justify-content-center"
                                        >
                                            <RefreshCw size={15} />
                                        </Button>
                                    </InputGroup>
                                </Form.Group>
                            </Col>
                            <Col md={2}>
                                <Form.Group controlId="discountPercentage">
                                    <Form.Label>{t('adminPage.percentage')}</Form.Label>
                                    <Form.Control
                                        type="number"
                                        min={1}
                                        max={100}
                                        value={percentage}
                                        onChange={(e) => setPercentage(Number(e.target.value))}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={2}>
                                <Form.Group controlId="discountMaxUses">
                                    <Form.Label>{t('adminPage.maxUses')}</Form.Label>
                                    <Form.Control
                                        type="number"
                                        min={1}
                                        value={maxUses}
                                        onChange={(e) => {
                                            const nextMax = Math.max(1, Number(e.target.value));
                                            setMaxUses(nextMax);
                                            if (action === 'create' || usesLeft > nextMax) {
                                                setUsesLeft(nextMax);
                                            }
                                        }}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={1}>
                                <Form.Group controlId="discountUsesLeft">
                                    <Form.Label>{t('adminPage.usesLeft')}</Form.Label>
                                    <Form.Control
                                        type="number"
                                        min={0}
                                        max={maxUses}
                                        value={usesLeft}
                                        onChange={(e) =>
                                            setUsesLeft(
                                                Math.min(
                                                    maxUses,
                                                    Math.max(0, Number(e.target.value)),
                                                ),
                                            )
                                        }
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={2}>
                                <Form.Group controlId="discountExpiresAt">
                                    <Form.Label>{t('adminPage.expiresAt')}</Form.Label>
                                    <Form.Control
                                        type="date"
                                        min={action === 'create' ? todayIso : undefined}
                                        value={expiresAt}
                                        onChange={(e) => setExpiresAt(e.target.value)}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={2}>
                                <Button
                                    variant="primary"
                                    type="submit"
                                    className="w-100"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <>
                                            <Spinner animation="border" size="sm" className="me-2" />
                                            {action === 'create'
                                                ? t('adminPage.action.saving')
                                                : t('adminPage.action.updating')}
                                        </>
                                    ) : action === 'create' ? (
                                        t('adminPage.action.save')
                                    ) : (
                                        t('adminPage.action.update')
                                    )}
                                </Button>
                            </Col>
                        </Row>
                    </Form>
                </Card.Body>
            </Card>

            <Card className="shadow-sm">
                <Card.Header className="bg-white py-3">
                    <Row className="align-items-center mb-3">
                        <Col>
                            <h5 className="mb-0">{t('adminPage.discounts')}</h5>
                        </Col>
                        <Col xs="auto" className="d-flex flex-wrap align-items-center gap-2">
                            <Button
                                variant="primary"
                                size="sm"
                                className="d-inline-flex align-items-center gap-1"
                                onClick={() => setSendDialogOpen(true)}
                            >
                                <Mail size={15} />
                                <span>{t('adminPage.sendCodes.button')}</span>
                            </Button>
                            <Button
                                variant="outline-secondary"
                                size="sm"
                                className="d-inline-flex align-items-center gap-1"
                                disabled={filteredItems.length === 0}
                                title={t('adminPage.action.downloadTitle')}
                                onClick={() =>
                                    downloadTableCsv(
                                        'discounts.csv',
                                        [
                                            '#',
                                            t('adminPage.code'),
                                            t('adminPage.percentage'),
                                            t('adminPage.maxUses'),
                                            t('adminPage.usesLeft'),
                                            t('adminPage.expiresAt'),
                                            t('adminPage.status'),
                                        ],
                                        filteredItems.map((item, idx) => {
                                            const statusKey = item.is_expired
                                                ? 'expired'
                                                : item.status;
                                            return [
                                                idx + 1,
                                                item.code ?? '',
                                                `${item.percentage}%`,
                                                item.max_uses,
                                                item.uses_left,
                                                item.expires_at ?? '',
                                                t(`adminPage.discountStatus.${statusKey}`, {
                                                    defaultValue: statusKey,
                                                }),
                                            ];
                                        }),
                                    )
                                }
                            >
                                <Download size={15} />
                                <span>{t('adminPage.action.download')}</span>
                            </Button>
                            <Form.Label className="mb-0 text-muted small">
                                {t('adminPage.showPerPage')}
                            </Form.Label>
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

                    <Row className="g-2 align-items-center">
                        <Col md={5}>
                            <Form.Control
                                size="sm"
                                type="text"
                                placeholder={t('adminPage.filter.code')}
                                value={filterCode}
                                onChange={(e) => {
                                    setFilterCode(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </Col>
                        <Col md={4}>
                            <Form.Select
                                size="sm"
                                aria-label="Filter discount status"
                                value={filterStatus}
                                onChange={(e) => {
                                    setFilterStatus(e.target.value);
                                    setCurrentPage(1);
                                }}
                            >
                                <option value="">{t('adminPage.selectStatus')}</option>
                                <option value="unused">
                                    {t('adminPage.discountStatus.unused')}
                                </option>
                                <option value="used">
                                    {t('adminPage.discountStatus.used')}
                                </option>
                                <option value="expired">
                                    {t('adminPage.discountStatus.expired')}
                                </option>
                            </Form.Select>
                        </Col>
                        <Col md={3}>
                            <Button
                                variant="secondary"
                                size="sm"
                                className="w-100"
                                onClick={handleClearFilters}
                                disabled={!filterCode && !filterStatus}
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
                                <th>{t('adminPage.code')}</th>
                                <th>{t('adminPage.percentage')}</th>
                                <th>{t('adminPage.maxUses')}</th>
                                <th>{t('adminPage.usesLeft')}</th>
                                <th>{t('adminPage.expiresAt')}</th>
                                <th>{t('adminPage.status')}</th>
                                <th className="text-center" style={{ width: '96px' }}>
                                    {t('adminPage.action.title')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredItems.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="text-center text-muted py-4">
                                        {t('adminPage.table.noItems')}
                                    </td>
                                </tr>
                            ) : (
                                currentItems.map((item, index) => {
                                    const statusKey = item.is_expired
                                        ? 'expired'
                                        : item.status;
                                    const badgeBg = item.is_expired
                                        ? 'danger'
                                        : item.status === 'unused'
                                          ? 'success'
                                          : 'secondary';
                                    return (
                                        <tr key={item.id}>
                                            <td>{indexOfFirstItem + index + 1}</td>
                                            <td className="font-mono font-semibold">
                                                {item.code}
                                            </td>
                                            <td>{item.percentage}%</td>
                                            <td>{item.max_uses}</td>
                                            <td>{item.uses_left}</td>
                                            <td>{item.expires_at ?? '—'}</td>
                                            <td>
                                                <Badge bg={badgeBg}>
                                                    {t(
                                                        `adminPage.discountStatus.${statusKey}`,
                                                        { defaultValue: statusKey },
                                                    )}
                                                </Badge>
                                            </td>
                                            <td className="text-center">
                                                <div className="d-flex justify-content-center gap-1">
                                                    <Button
                                                        variant="outline-primary"
                                                        size="sm"
                                                        className="d-inline-flex align-items-center justify-content-center p-1"
                                                        onClick={() => handleEditItem(item)}
                                                        title={t('adminPage.action.editTitle')}
                                                        aria-label={t('adminPage.action.edit')}
                                                    >
                                                        <Pencil size={15} />
                                                    </Button>
                                                    <Button
                                                        variant="outline-danger"
                                                        size="sm"
                                                        className="d-inline-flex align-items-center justify-content-center p-1"
                                                        onClick={() =>
                                                            handleDeleteItem(Number(item.id))
                                                        }
                                                        title={t('adminPage.action.deleteTitle')}
                                                        aria-label={t('adminPage.action.delete')}
                                                    >
                                                        <Trash2 size={15} />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </Table>
                </Card.Body>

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

            <SendDiscountDialog
                open={sendDialogOpen}
                onClose={() => setSendDialogOpen(false)}
                availableDiscounts={items}
                onSentSuccess={(msg) => setSuccessBanner(msg)}
            />
        </div>
    );
};

export default DiscountListPage;
