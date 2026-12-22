import React, { useCallback, useEffect, useState } from 'react';
import {
    Badge,
    Button,
    Card,
    Col,
    Form,
    Row,
    Spinner,
    Table,
} from 'react-bootstrap';
import Alert from '@mui/material/Alert';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { useTranslation } from 'react-i18next';
import { Download, Pencil, Trash2 } from 'lucide-react';
import api from '../services/api';
import { ApiUrls } from '../utils/ApiUrls';
import type {
    Announcement,
    AnnouncementType,
    Discount,
} from '../interfaces/interfaces';
import {
    createAnnouncement,
    deleteAnnouncement,
    toggleAnnouncementEnabled,
    updateAnnouncement,
} from '../services/announcementService';
import { downloadTableCsv } from '../services/utils';
import { PaginationBar } from '../components/PaginationBar';
import { renderFormattedParagraph } from '../components/InformationBanner';

const ANNOUNCEMENT_TYPES: AnnouncementType[] = [
    'discount',
    'delivery',
    'promotion',
    'info',
];

function notifyBannerRefresh() {
    window.dispatchEvent(new Event('announcements-updated'));
}

export const AnnouncementListPage: React.FC = () => {
    const { t } = useTranslation();
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [error, setError] = useState<string | null>(null);
    const [items, setItems] = useState<Announcement[]>([]);
    const [discounts, setDiscounts] = useState<Discount[]>([]);

    // Pagination state
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [itemsPerPage, setItemsPerPage] = useState<number>(10);

    // Filter state
    const [filterText, setFilterText] = useState<string>('');
    const [filterType, setFilterType] = useState<string>('');

    // Form state
    const [action, setAction] = useState<'create' | 'update'>('create');
    const [loading, setLoading] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [editId, setEditId] = useState<number>(0);
    const [textEn, setTextEn] = useState<string>('');
    const [textEs, setTextEs] = useState<string>('');
    const [type, setType] = useState<AnnouncementType>('info');
    const [selectedDiscountId, setSelectedDiscountId] = useState<string>('');
    const [enabled, setEnabled] = useState<boolean>(true);
    const [previewLang, setPreviewLang] = useState<'en' | 'es'>('en');

    const fetchItems = useCallback(async () => {
        try {
            const data = await api.apiGet<Announcement[]>(ApiUrls.announcements);
            setItems(data);
            setStatus('success');
        } catch (err) {
            setItems([]);
            setStatus('error');
            setError('Failed to fetch announcements: ' + err);
        }
    }, []);

    const fetchDiscounts = useCallback(async () => {
        try {
            const data = await api.apiGet<Discount[]>(ApiUrls.discounts);
            setDiscounts(
                data.filter(
                    (d) => d.status === 'unused' && d.uses_left > 0 && !d.is_expired,
                ),
            );
        } catch {
            setDiscounts([]);
        }
    }, []);

    useEffect(() => {
        fetchItems();
        fetchDiscounts();
    }, [fetchItems, fetchDiscounts]);

    const handleClearForm = () => {
        setEditId(0);
        setTextEn('');
        setTextEs('');
        setType('info');
        setSelectedDiscountId('');
        setEnabled(true);
        setAction('create');
    };

    const handleDiscountSelect = (discountId: string) => {
        setSelectedDiscountId(discountId);
        const chosen = discounts.find((d) => String(d.id) === discountId);
        if (!chosen) return;

        const enSnippet = t('announcementsPage.discountSnippet', {
            lng: 'en',
            percentage: chosen.percentage,
            code: chosen.code,
        });
        const esSnippet = t('announcementsPage.discountSnippet', {
            lng: 'es',
            percentage: chosen.percentage,
            code: chosen.code,
        });

        setTextEn((prev) => {
            const trimmed = prev.trim();
            if (!trimmed) return enSnippet;
            return trimmed.includes(chosen.code) ? prev : `${trimmed} — ${enSnippet}`;
        });
        setTextEs((prev) => {
            const trimmed = prev.trim();
            if (!trimmed) return esSnippet;
            return trimmed.includes(chosen.code) ? prev : `${trimmed} — ${esSnippet}`;
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        if (!textEn.trim() || !textEs.trim()) return;

        setLoading(true);
        const payload = {
            id: editId || undefined,
            text_en: textEn.trim(),
            text_es: textEs.trim(),
            type,
            enabled,
        };

        const response =
            action === 'create'
                ? await createAnnouncement(payload)
                : await updateAnnouncement(payload);

        if (response) {
            await fetchItems();
            notifyBannerRefresh();
            setStatus('success');
            handleClearForm();
        } else {
            setStatus('error');
            setErrorMessage(
                action === 'create'
                    ? 'Failed to create announcement'
                    : 'Failed to update announcement',
            );
        }
        setLoading(false);
    };

    const handleEditItem = (item: Announcement) => {
        setErrorMessage(null);
        setEditId(Number(item.id));
        setTextEn(item.text_en);
        setTextEs(item.text_es);
        setType(item.type);
        setSelectedDiscountId('');
        setEnabled(item.enabled);
        setAction('update');
    };

    const handleToggleSwitch = async (item: Announcement) => {
        const nextEnabled = !item.enabled;
        const updated = await toggleAnnouncementEnabled(item.id, nextEnabled);
        if (updated) {
            setItems((prev) =>
                prev.map((row) =>
                    Number(row.id) === Number(item.id) ? updated : row,
                ),
            );
            notifyBannerRefresh();
        } else {
            setError('Failed to update announcement status');
        }
    };

    const handleDeleteItem = async (id: number) => {
        const ok = await deleteAnnouncement(id);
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
            notifyBannerRefresh();
        } else {
            setStatus('error');
            setError('Failed to delete announcement');
        }
    };

    const handleClearFilters = () => {
        setFilterText('');
        setFilterType('');
        setCurrentPage(1);
    };

    const filteredItems = items.filter((item) => {
        const query = filterText.trim().toLowerCase();
        const matchesText =
            !query ||
            (item.text_en ?? '').toLowerCase().includes(query) ||
            (item.text_es ?? '').toLowerCase().includes(query);
        const matchesType = !filterType || item.type === filterType;
        return matchesText && matchesType;
    });

    const totalItems = filteredItems.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredItems.slice(indexOfFirstItem, indexOfLastItem);

    const previewText = previewLang === 'en' ? textEn.trim() : textEs.trim();

    if (status === 'loading') return <p>{t('items.loadingItems')}</p>;

    return (
        <div className="container py-4">
            {error && (
                <Alert severity="error" className="mb-3" onClose={() => setError(null)}>
                    {error}
                </Alert>
            )}

            <Card className="shadow-sm mb-4">
                <Card.Body>
                    <Card.Title className="mb-3">
                        {action === 'create'
                            ? t('announcementsPage.addNew')
                            : t('announcementsPage.update')}
                    </Card.Title>
                    {errorMessage && (
                        <Alert severity="error" className="mb-3">
                            {errorMessage}
                        </Alert>
                    )}

                    {/* Single-column Form */}
                    <Form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
                        <Form.Group controlId="announcementType">
                            <Form.Label>{t('announcementsPage.type')}</Form.Label>
                            <Form.Select
                                value={type}
                                onChange={(e) => {
                                    const nextType = e.target.value as AnnouncementType;
                                    setType(nextType);
                                    if (nextType !== 'discount') {
                                        setSelectedDiscountId('');
                                    }
                                }}
                            >
                                {ANNOUNCEMENT_TYPES.map((tKey) => (
                                    <option key={tKey} value={tKey}>
                                        {t(`announcementsPage.types.${tKey}`)}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>

                        {type === 'discount' && (
                            <Form.Group controlId="announcementDiscountSelect">
                                <Form.Label>
                                    {t('announcementsPage.availableDiscount')}
                                </Form.Label>
                                <Form.Select
                                    value={selectedDiscountId}
                                    onChange={(e) => handleDiscountSelect(e.target.value)}
                                >
                                    <option value="">
                                        {discounts.length > 0
                                            ? t('announcementsPage.selectDiscount')
                                            : t('announcementsPage.noAvailableDiscounts')}
                                    </option>
                                    {discounts.map((disc) => (
                                        <option key={disc.id} value={String(disc.id)}>
                                            {disc.code} ({disc.percentage}%)
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        )}

                        <Form.Group controlId="announcementTextEn">
                            <Form.Label>{t('announcementsPage.textEn')}</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                placeholder={t('announcementsPage.textEnPlaceholder')}
                                value={textEn}
                                onChange={(e) => setTextEn(e.target.value)}
                                required
                            />
                        </Form.Group>

                        <Form.Group controlId="announcementTextEs">
                            <Form.Label>{t('announcementsPage.textEs')}</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                placeholder={t('announcementsPage.textEsPlaceholder')}
                                value={textEs}
                                onChange={(e) => setTextEs(e.target.value)}
                                required
                            />
                            <Form.Text className="text-muted">
                                {t('announcementsPage.formattingHint')}
                            </Form.Text>
                        </Form.Group>

                        <Form.Check
                            id="announcementEnabled"
                            type="checkbox"
                            label={t('announcementsPage.enabled')}
                            className='w-80'
                            checked={enabled}
                            onChange={(e) => setEnabled(e.target.checked)}
                        />

                        <div className="d-flex gap-2">
                            <Button variant="primary" type="submit" disabled={loading}>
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
                            {action === 'update' && (
                                <Button
                                    variant="outline-secondary"
                                    type="button"
                                    onClick={handleClearForm}
                                >
                                    {t('adminPage.sendCodes.cancel')}
                                </Button>
                            )}
                        </div>
                    </Form>

                    {/* Banner Preview with EN / ES Toggle */}
                    <div className="mt-4 pt-3 border-top">
                        <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="fw-semibold small text-muted text-uppercase">
                                {t('announcementsPage.preview')}
                            </span>
                            <ToggleButtonGroup
                                value={previewLang}
                                exclusive
                                size="small"
                                onChange={(_e, nextLang: 'en' | 'es' | null) => {
                                    if (nextLang !== null) setPreviewLang(nextLang);
                                }}
                                aria-label="Preview language"
                            >
                                <ToggleButton value="en">EN</ToggleButton>
                                <ToggleButton value="es">ES</ToggleButton>
                            </ToggleButtonGroup>
                        </div>
                        <div className="rounded-lg bg-[#1976d2] px-3 py-2 text-center text-xs sm:text-sm text-white shadow-sm">
                            {previewText ? (
                                renderFormattedParagraph(previewText)
                            ) : (
                                <span className="opacity-75">
                                    {t('announcementsPage.previewEmpty')}
                                </span>
                            )}
                        </div>
                    </div>
                </Card.Body>
            </Card>

            {/* Announcements Table */}
            <Card className="shadow-sm">
                <Card.Header className="bg-white py-3">
                    <Row className="align-items-center mb-3">
                        <Col>
                            <h5 className="mb-0">{t('announcementsPage.title')}</h5>
                        </Col>
                        <Col xs="auto" className="d-flex align-items-center gap-2">
                            <Button
                                variant="outline-secondary"
                                size="sm"
                                className="d-inline-flex align-items-center gap-1"
                                disabled={filteredItems.length === 0}
                                title={t('adminPage.action.downloadTitle')}
                                onClick={() =>
                                    downloadTableCsv(
                                        'announcements.csv',
                                        [
                                            '#',
                                            t('announcementsPage.textEn'),
                                            t('announcementsPage.translation'),
                                            t('announcementsPage.type'),
                                            t('announcementsPage.enabled'),
                                        ],
                                        filteredItems.map((item, idx) => [
                                            idx + 1,
                                            item.text_en,
                                            item.text_es,
                                            t(`announcementsPage.types.${item.type}`, {
                                                defaultValue: item.type,
                                            }),
                                            item.enabled
                                                ? t('adminPage.table.yes')
                                                : t('adminPage.table.no'),
                                        ]),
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
                                onChange={(e) => {
                                    setItemsPerPage(Number(e.target.value));
                                    setCurrentPage(1);
                                }}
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
                                placeholder={t('announcementsPage.filterByText')}
                                value={filterText}
                                onChange={(e) => {
                                    setFilterText(e.target.value);
                                    setCurrentPage(1);
                                }}
                            />
                        </Col>
                        <Col md={4}>
                            <Form.Select
                                size="sm"
                                aria-label="Filter announcement type"
                                value={filterType}
                                onChange={(e) => {
                                    setFilterType(e.target.value);
                                    setCurrentPage(1);
                                }}
                            >
                                <option value="">{t('announcementsPage.allTypes')}</option>
                                {ANNOUNCEMENT_TYPES.map((tKey) => (
                                    <option key={tKey} value={tKey}>
                                        {t(`announcementsPage.types.${tKey}`)}
                                    </option>
                                ))}
                            </Form.Select>
                        </Col>
                        <Col md={3}>
                            <Button
                                variant="secondary"
                                size="sm"
                                className="w-100"
                                onClick={handleClearFilters}
                                disabled={!filterText && !filterType}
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
                                <th>{t('announcementsPage.textEn')}</th>
                                <th>{t('announcementsPage.translation')}</th>
                                <th>{t('announcementsPage.type')}</th>
                                <th className="text-center">
                                    {t('announcementsPage.enabled')}
                                </th>
                                <th className="text-center" style={{ width: '96px' }}>
                                    {t('adminPage.action.title')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredItems.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="text-center text-muted py-4">
                                        {t('adminPage.table.noItems')}
                                    </td>
                                </tr>
                            ) : (
                                currentItems.map((item, index) => (
                                    <tr key={item.id}>
                                        <td>{indexOfFirstItem + index + 1}</td>
                                        <td>{item.text_en}</td>
                                        <td>{item.text_es}</td>
                                        <td>
                                            <Badge bg="info" text="dark">
                                                {t(`announcementsPage.types.${item.type}`, {
                                                    defaultValue: item.type,
                                                })}
                                            </Badge>
                                        </td>
                                        <td className="text-center">
                                            <Form.Check
                                                type="switch"
                                                id={`announcement-switch-${item.id}`}
                                                aria-label={`Toggle ${item.text_en}`}
                                                checked={item.enabled}
                                                onChange={() => handleToggleSwitch(item)}
                                                className="d-inline-block"
                                            />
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
                                ))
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
        </div>
    );
};

export default AnnouncementListPage;
