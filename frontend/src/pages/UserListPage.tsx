import React, { useState, useCallback, useEffect } from 'react';
import { ApiUrls } from '../utils/ApiUrls';
import type { User } from '../interfaces/interfaces';
import { Table, Button, Form, Card, Row, Col, Spinner } from 'react-bootstrap';
import api from '../services/api';
import { createUser, updateUser, deleteUser } from '../services/userService';
import { formatDate, downloadTableCsv } from '../services/utils';
import { PaginationBar } from '../components/PaginationBar';
import Alert from '@mui/material/Alert';
import { useTranslation } from 'react-i18next';
import { Download, Pencil, Trash2 } from 'lucide-react';

export const UserListPage: React.FC = () => {
    const { t } = useTranslation();
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [error, setError] = useState<string | null>(null);
    const [items, setItems] = useState<User[]>([]);

    // 1. Pagination State
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [itemsPerPage, setItemsPerPage] = useState<number>(10);

    // Filter State
    const [filterUsername, setFilterUsername] = useState<string>('');
    const [filterEmail, setFilterEmail] = useState<string>('');
    const [filterFirstName, setFilterFirstName] = useState<string>('');
    const [filterLastname, setFilterLastName] = useState<string>('');

    const handleClearFilters = () => {
        setFilterUsername('');
        setFilterEmail('');
        setFilterFirstName('');
        setFilterLastName('');
    };


    // Get target items from db
    const fetchItems = useCallback(async () => {
        const url = `${ApiUrls.getUsers}`;
        try {
            const data = await api.apiGet<User[]>(url);
            setItems(data);
            setStatus('success');
        } catch (err) {
            setItems([]);
            setStatus('error');
            setError('Failed to fetch items: ' + err);
        }
    }, []);

    // Form Input State
    const [action, setAction] = useState<'create' | 'update'>('create');
    const [loading, setLoading] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [newItemId, setNewItemId] = useState<number>(0);
    const [newItemUsername, setNewItemUsername] = useState<string>('');
    const [newItemEmail, setNewItemEmail] = useState<string>('');
    const [newItemFirstName, setNewItemFirstName] = useState<string>('');
    const [newItemLastName, setNewItemLastName] = useState<string>('');
    const [newItemRole, setNewItemRole] = useState<string>('user');
    const [newItemPassword, setNewItemPassword] = useState<string>('');

    const handleClearUserForm = () => {
        setNewItemId(0);
        setNewItemUsername('');
        setNewItemEmail('');
        setNewItemFirstName('');
        setNewItemLastName('');
        setNewItemRole('user');
        setNewItemPassword('');
    };

    // Add / Update Item Handler
    const handleAddItem = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);
        if (!newItemUsername.trim() || !newItemEmail.trim()) return;

        const newItem: User = {
            id: newItemId,
            username: newItemUsername,
            password: newItemPassword,
            email: newItemEmail,
            first_name: newItemFirstName,
            last_name: newItemLastName,
            role: newItemRole || 'user',
        };

        setLoading(true);
        const response =
            action === 'create' ? await createUser(newItem) : await updateUser(newItem);

        if (response) {
            await fetchItems();
            setStatus('success');
            if (action !== 'create') {
                setAction('create');
            }
            handleClearUserForm();
        } else {
            setStatus('error');
            setErrorMessage(
                action === 'create' ? 'Failed to create user' : 'Failed to update user'
            );
        }

        setLoading(false);
    };

    // Edit Item Handler
    const handleEditItem = (item: User) => {
        setNewItemId(Number(item.id));
        setNewItemUsername(item.username);
        setNewItemEmail(item.email);
        setNewItemFirstName(item.first_name);
        setNewItemLastName(item.last_name);
        setNewItemRole(item.role || 'user');
        setNewItemPassword('');
        setAction('update');
    };

    // Delete Item Handler
    const handleDeleteItem = async (id: number) => {
        const response = await deleteUser(id);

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

    // Filter items by username, email, first name and last name
    const filteredItems = items.filter((item) => {
        const matchesUsername = (item.username ?? '')
            .toLowerCase()
            .includes(filterUsername.trim().toLowerCase());
        const matchesEmail = (item.email ?? '')
            .toLowerCase()
            .includes(filterEmail.trim().toLowerCase());
        const matchFirstName = (item.first_name ?? '')
            .toLowerCase()
            .includes(filterFirstName.trim().toLowerCase());
        const matchLastName = (item.last_name ?? '')
            .toLowerCase()
            .includes(filterLastname.trim().toLowerCase());

        return matchesUsername && matchesEmail && matchFirstName && matchLastName;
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
            <Card className="shadow-sm mb-4">
                <Card.Body>
                    <Card.Title className="mb-4">
                        {action === 'create' ? t('adminPage.addNewUser') : t('adminPage.updateUser')}
                    </Card.Title>
                    {errorMessage && <Alert severity="error" className="mb-3">{errorMessage}</Alert>}
                    {/* Add Item Form */}
                    <Form onSubmit={handleAddItem}>
                        <Row className="g-3 align-items-end">
                            <Col md={4}>
                                <Form.Group controlId="itemUsername">
                                    <Form.Label>{t('loginPage.username')}</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder={t('adminPage.placeholders.username')}
                                        value={newItemUsername}
                                        onChange={(e) => setNewItemUsername(e.target.value)}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group controlId="itemEmail">
                                    <Form.Label>{t('loginPage.mail')}</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder={t('adminPage.placeholders.email')}
                                        value={newItemEmail}
                                        onChange={(e) => setNewItemEmail(e.target.value)}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group controlId="itemPassword">
                                    <Form.Label>{t('loginPage.password')}</Form.Label>
                                    <Form.Control
                                        type="password"
                                        placeholder={action === 'create' ? t('loginPage.password') : t('adminPage.placeholders.keepPassword')}
                                        value={newItemPassword}
                                        onChange={(e) => setNewItemPassword(e.target.value)}
                                        required={action === 'create'}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group controlId="itemFirstName">
                                    <Form.Label>{t('loginPage.firstName')}</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder={t('adminPage.placeholders.firstName')}
                                        value={newItemFirstName}
                                        onChange={(e) => setNewItemFirstName(e.target.value)}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group controlId="itemLastName">
                                    <Form.Label>{t('loginPage.lastName')}</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder={t('adminPage.placeholders.lastName')}
                                        value={newItemLastName}
                                        onChange={(e) => setNewItemLastName(e.target.value)}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={2}>
                                <Form.Group controlId="itemRole">
                                    <Form.Label>{t('adminPage.role')}</Form.Label>
                                    <Form.Select
                                        name="role"
                                        value={newItemRole}
                                        onChange={(e) => setNewItemRole(e.target.value)}
                                        required
                                    >
                                        <option value="">{t('adminPage.selectRole')}</option>
                                        <option value="admin">{t('adminPage.roles.admin')}</option>
                                        <option value="editor">{t('adminPage.roles.editor')}</option>
                                        <option value="user">{t('adminPage.roles.user')}</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={2} className="align-center justify-center">
                                <Button variant="primary" type="submit" className="w-100" disabled={loading}>
                                    {loading ? (
                                        <>
                                            <Spinner animation="border" size="sm" className="me-2" />
                                            {action === 'create' ? t('adminPage.action.saving') : t('adminPage.action.updating')}
                                        </>
                                    ) : (
                                        action === 'create' ? t('adminPage.action.save') : t('adminPage.action.update')
                                    )}
                                </Button>
                            </Col>
                        </Row>
                    </Form>
                    {error ? <p className="text-danger">{error}</p> : null}
                </Card.Body>
            </Card>

            {/* React Bootstrap Table */}
            <Card className="shadow-sm">
                <Card.Header className="bg-white py-3">
                    <Row className="align-items-center mb-3">
                        <Col>
                            <h5 className="mb-0">{t('adminPage.users')}</h5>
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
                                        'users.csv',
                                        [
                                            '#',
                                            t('loginPage.username'),
                                            t('loginPage.mail'),
                                            t('loginPage.firstName'),
                                            t('loginPage.lastName'),
                                            t('adminPage.role'),
                                            t('adminPage.lastLogin'),
                                        ],
                                        filteredItems.map((item, idx) => [
                                            idx + 1,
                                            item.username ?? '',
                                            item.email ?? '',
                                            item.first_name ?? '',
                                            item.last_name ?? '',
                                            item.role ? t(`adminPage.roles.${item.role}`, { defaultValue: item.role }) : '',
                                            item.last_login ? formatDate(item.last_login) : '',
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
                    {/* Filter inputs */}
                    <Row className="g-2 align-items-center">
                        <Col md={3}>
                            <Form.Control
                                size="sm"
                                type="text"
                                placeholder={t('adminPage.filter.username')}
                                value={filterUsername}
                                onChange={(e) => {
                                    setFilterUsername(e.target.value)
                                    setCurrentPage(1);
                                }}
                            />
                        </Col>
                        <Col md={3}>
                            <Form.Control
                                size="sm"
                                type="text"
                                placeholder={t('adminPage.filter.email')}
                                value={filterEmail}
                                onChange={(e) => {
                                    setFilterEmail(e.target.value)
                                    setCurrentPage(1);
                                }}
                            />
                        </Col>
                        <Col md={2}>
                            <Form.Control
                                size="sm"
                                type="text"
                                placeholder={t('adminPage.filter.firstName')}
                                value={filterFirstName}
                                onChange={(e) => {
                                    setFilterFirstName(e.target.value)
                                    setCurrentPage(1);
                                }}
                            />
                        </Col>
                        <Col md={2}>
                            <Form.Control
                                size="sm"
                                type="text"
                                placeholder={t('adminPage.filter.lastName')}
                                value={filterLastname}
                                onChange={(e) => {
                                    setFilterLastName(e.target.value)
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
                                disabled={!filterEmail && !filterUsername && !filterFirstName && !filterLastname}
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
                                <th>{t('loginPage.username')}</th>
                                <th>{t('loginPage.mail')}</th>
                                <th>{t('loginPage.firstName')}</th>
                                <th>{t('loginPage.lastName')}</th>
                                <th>{t('adminPage.role')}</th>
                                <th>{t('adminPage.lastLogin')}</th>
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
                                currentItems.map((item, index) => (
                                    <tr key={item.id}>
                                        <td>{indexOfFirstItem + index + 1}</td>
                                        <td>{item.username}</td>
                                        <td>{item.email}</td>
                                        <td>{item.first_name ? item.first_name : '—'}</td>
                                        <td>{item.last_name ? item.last_name : '—'}</td>
                                        <td>{item.role ? t(`adminPage.roles.${item.role}`, { defaultValue: item.role }) : item.role}</td>
                                        <td>{item.last_login ? formatDate(item.last_login) : '—'}</td>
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
                                                    onClick={() => handleDeleteItem(Number(item.id))}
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