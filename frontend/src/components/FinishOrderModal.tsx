import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Spinner from 'react-bootstrap/Spinner';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Modal from '@mui/material/Modal';
import api from '../services/api';
import { ApiUrls } from '../utils/ApiUrls';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const style = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    maxWidth: '95vw',
    width: 900,
    maxHeight: '100vh',
    bgcolor: 'background.paper',
    border: '3px solid lightgrey',
    borderRadius: '10px',
    boxShadow: 34,
    p: 4,
    display: 'flex',
    flexDirection: 'column',
    gap: 1,
    alignItems: 'stretch',
    justifyContent: 'space-between',
};

// Standard regex patterns
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+[1-9]\d{1,3}\d{4,12}$/; // Django ISO 3166 1

interface FinishOrderFormProps {
    clientName: string;
    clientEmail: string;
    clientContact: string;
    items: any[];
    totalPrice: number;
}

export interface CreateOrderPayload {
    client_name: string;
    client_email: string;
    client_contact: string;
    photo_ids: (string | number)[];
    price: number;
    discount_code?: string;
}

const createIdempotencyKey = (): string =>
    globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const defaultCreateOrder = (order: CreateOrderPayload, idempotencyKey?: string): Promise<unknown> =>
    api.apiPost(
        ApiUrls.createOrder,
        order,
        idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    );

export const FinishOrderModal: React.FC<{
    trigger?: React.ReactNode;
    onSubmitOrder?: (order: CreateOrderPayload, idempotencyKey?: string) => Promise<unknown>;
}> = ({ trigger, onSubmitOrder = defaultCreateOrder }) => {
    const [open, setOpen] = useState(false);
    const idempotencyKeyRef = useRef<string>(createIdempotencyKey());
    const handleOpen = () => { setOpen(true) };
    const handleClose = () => { setOpen(false) };
    const {
        items,
        totalPrice,
        appliedDiscount = null,
        discountAmount = 0,
        finalPrice,
        clearCart,
    } = useCart();
    const effectiveFinalPrice = finalPrice ?? totalPrice;
    const { t } = useTranslation();
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const navigate = useNavigate();
    const { user } = useAuth();

    const [touched, setTouched] = useState({
        email: false,
        contact: false,
    });

    const [formData, setFormData] = useState<FinishOrderFormProps>({
        clientName: user ? `${user.first_name} ${user.last_name}` : '',
        clientEmail: user ? user.email : '',
        clientContact: '',
        items: items.length > 0 ? items : [],
        totalPrice: totalPrice ? totalPrice : 0,
    });

    useEffect(() => {
        if (!user) return;

        setFormData((currentFormData) => ({
            ...currentFormData,
            clientName: `${user.first_name} ${user.last_name}`,
            clientEmail: user.email,
        }));
    }, [user]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        if (name === 'clientContact') setErrorMessage(null);
    };

    const handleBlur = (field: 'email' | 'contact') => {
        setTouched({ ...touched, [field]: true });
    };

    //Validation checks
    const isEmailInvalid = touched.email && !EMAIL_REGEX.test(formData.clientEmail);
    const isContactInvalid = touched.contact && !PHONE_REGEX.test(formData.clientContact);

    const handleFinishOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        // Mark all as touched on submit check
        setTouched({ email: true, contact: true });

        if (!EMAIL_REGEX.test(formData.clientEmail) || !PHONE_REGEX.test(formData.clientContact)) {
            setLoading(false);
            return; // Stop submission if invalid
        }

        const newOrder: CreateOrderPayload = {
            client_name: formData.clientName,
            client_email: formData.clientEmail,
            client_contact: formData.clientContact,
            photo_ids: items.map((item) => item.photo.id),
            price: effectiveFinalPrice,
            ...(appliedDiscount?.code ? { discount_code: appliedDiscount.code } : {}),
        };

        try {
            // Create order
            await onSubmitOrder(newOrder, idempotencyKeyRef.current);

            setSuccessMessage(t('cart.finishOrderModal.successMessage'));
            idempotencyKeyRef.current = createIdempotencyKey();
            clearCart();
            setOpen(false);
            navigate('/');
        } catch (err) {
            console.log('error message: ', errorMessage);
            console.log('Error creating order: ', err);
            setErrorMessage(`${t('cart.finishOrderModal.errorMessage')}, ${err}`);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div>
            {trigger ? (
                <span onClick={handleOpen}>{trigger}</span>
            ) : (
                <Button variant="dark" onClick={handleOpen}>{t('cart.finishOrder')}</Button>
            )
            }
            <div>
                <Modal
                    open={open}
                    onClose={handleClose}
                    aria-labelledby="finish-order-modal"
                    aria-describedby="Finish order modal for completing the purchase"
                >
                    <Box sx={style}>
                        <Stack className="flex flex-col gap-2">
                            {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
                            {successMessage && <Alert severity="success">{successMessage}</Alert>}
                            <Form className="flex flex-col gap-2" onSubmit={handleFinishOrder}>
                                <Form.Group controlId="formContactName">
                                    <Form.Label>{t('adminPage.name')}</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="clientName"
                                        value={formData.clientName}
                                        onChange={handleChange}
                                        placeholder={t('cart.finishOrderModal.namePlaceholder')}
                                        required
                                    />
                                </Form.Group>
                                <Form.Group controlId="formEmail">
                                    <Form.Label>{t('loginPage.mail')}</Form.Label>
                                    <Form.Control
                                        type="email"
                                        name="clientEmail"
                                        value={formData.clientEmail}
                                        onChange={handleChange}
                                        placeholder={t('cart.finishOrderModal.emailPlaceholder')}
                                        onBlur={() => handleBlur("email")}
                                        isInvalid={isEmailInvalid}
                                        required
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {t('cart.finishOrderModal.invalidEmail')}
                                    </Form.Control.Feedback>
                                </Form.Group>
                                <Form.Group controlId="formClientContact">
                                    <Form.Label>{t('adminPage.contact')}</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="clientContact"
                                        value={formData.clientContact}
                                        onChange={handleChange}
                                        placeholder="+33612345678"
                                        title={t('cart.finishOrderModal.contactTitle')}
                                        onBlur={() => handleBlur("contact")}
                                        isInvalid={isContactInvalid}
                                        required
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {t('cart.finishOrderModal.invalidContact')}
                                    </Form.Control.Feedback>
                                </Form.Group>
                                {discountAmount > 0 ? (
                                    <div className="mt-2 flex flex-col gap-0.5 text-sm">
                                        <div className="flex justify-between text-neutral-600">
                                            <span>{t('cart.subtotal')}</span>
                                            <span>$ {totalPrice.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between text-emerald-700">
                                            <span>{t('cart.discount')}</span>
                                            <span>- $ {discountAmount.toFixed(2)}</span>
                                        </div>
                                    </div>
                                ) : null}
                                <Typography variant="body1" sx={{ marginTop: '10px' }}>
                                    {t('cart.finishOrderModal.totalPrice')} $ {effectiveFinalPrice.toFixed(2)}
                                </Typography>
                                <div className="flex flex-col items-center justify-center gap-2">
                                    <Button
                                        className="mt-2 border rounded-full"
                                        variant="dark"
                                        size="lg"
                                        type="submit"
                                        disabled={loading || items.length === 0}
                                    >
                                        {loading ? (
                                            <>
                                                <Spinner animation="border" size="sm" className="me-2" />
                                                {t('cart.finishOrderModal.processing')}
                                            </>
                                        ) : (
                                            t('cart.finishOrderModal.completeOrder')
                                        )
                                        }
                                    </Button>
                                </div>
                            </Form>
                        </Stack>
                    </Box>
                </Modal>
            </div>
        </div>
    )
};