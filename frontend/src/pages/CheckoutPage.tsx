import React, { useState } from 'react';
import Box from '@mui/material/Box';
import List from '@mui/material/List';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import Link from '@mui/material/Link';
import { CartPhotoItem } from '../components/CartPhotoItem';
import { ListItem, ListSubheader } from '@mui/material';
import { ListGroup, ListGroupItem } from 'react-bootstrap';
import { useCart } from '../context/CartContext';
import { FinishOrderModal } from '../components/FinishOrderModal';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import { ApiUrls } from '../utils/ApiUrls';
import type { AppliedDiscount } from '../interfaces/interfaces';

export const CheckoutPage: React.FC = () => {
    const {
        items,
        totalPrice,
        appliedDiscount,
        applyDiscount,
        removeDiscount,
        discountAmount,
        finalPrice,
    } = useCart();
    const { t } = useTranslation();
    const [codeInput, setCodeInput] = useState<string>('');
    const [discountError, setDiscountError] = useState<string | null>(null);
    const [validating, setValidating] = useState<boolean>(false);

    const handleApplyDiscount = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = codeInput.trim();
        if (!trimmed) return;

        setValidating(true);
        setDiscountError(null);
        try {
            const validated = await api.apiPost<AppliedDiscount>(
                ApiUrls.validateDiscount,
                { code: trimmed },
            );
            applyDiscount(validated);
            setCodeInput('');
        } catch {
            setDiscountError(t('cart.invalidDiscount'));
        } finally {
            setValidating(false);
        }
    };

    return (
        <Box className="flex flex-col gap-2 p-3 w-full max-w-6xl m-auto">
            <Stack
                spacing={3}
                direction={{ xs: 'column', md: 'row' }}
                className="justify-between"
            >
                <Box component="section" className="w-full md:w-2/3">
                    <List>
                        <ListSubheader
                            sx={{
                                fontColor: 'darkGrey',
                                fontSize: '1.5rem',
                                marginBottom: '4px',
                                borderRadius: '12px',
                            }}
                        >
                            {t('cart.cartItems')} ({items?.length}{' '}
                            {items.length > 1 ? 'photos' : 'photo'})
                        </ListSubheader>
                        <ListGroup>
                            {items.map((item) => (
                                <ListGroupItem key={`item-${item.photo.id}-${item.size}`}>
                                    <CartPhotoItem
                                        photo={item.photo}
                                        size={item.size}
                                        component="cart"
                                    />
                                </ListGroupItem>
                            ))}
                        </ListGroup>
                    </List>
                </Box>
                <Box component="section" className="w-full md:w-1/3">
                    <div className="mb-3 border border-neutral-400 rounded-xl p-3 bg-white">
                        {appliedDiscount ? (
                            <div className="flex items-center justify-between gap-2 text-sm">
                                <span className="font-medium text-emerald-700">
                                    {t('cart.discountApplied', {
                                        percentage: appliedDiscount.percentage,
                                    })}
                                </span>
                                <Button
                                    variant="outline-secondary"
                                    size="sm"
                                    onClick={() => {
                                        removeDiscount();
                                        setDiscountError(null);
                                    }}
                                >
                                    {t('cart.removeDiscount')}
                                </Button>
                            </div>
                        ) : (
                            <Form onSubmit={handleApplyDiscount} className="flex flex-col gap-1.5">
                                <div className="flex gap-2">
                                    <Form.Control
                                        size="sm"
                                        type="text"
                                        value={codeInput}
                                        onChange={(e) => {
                                            setCodeInput(e.target.value);
                                            setDiscountError(null);
                                        }}
                                        placeholder={t('cart.discountPlaceholder')}
                                        disabled={validating || items.length === 0}
                                    />
                                    <Button
                                        type="submit"
                                        variant="outline-dark"
                                        size="sm"
                                        disabled={
                                            validating ||
                                            !codeInput.trim() ||
                                            items.length === 0
                                        }
                                    >
                                        {validating
                                            ? t('cart.applyingDiscount')
                                            : t('cart.applyDiscount')}
                                    </Button>
                                </div>
                                {discountError && (
                                    <span className="text-xs text-red-600 text-left">
                                        {discountError}
                                    </span>
                                )}
                            </Form>
                        )}
                    </div>

                    <List>
                        <ListSubheader
                            sx={{
                                fontColor: 'darkGrey',
                                fontSize: '1.5rem',
                                marginBottom: '4px',
                                borderRadius: '12px',
                            }}
                        >
                            {t('cart.resume')}
                        </ListSubheader>
                        <Divider />
                        <div className="border border-neutral-400 rounded-xl p-2 bg-white">
                            <ListGroupItem>
                                <ListItem
                                    className="flex flex-row px-4"
                                    sx={{ justifyContent: 'space-between' }}
                                >
                                    <p>{t('cart.subtotal')}</p>
                                    <span>$ {totalPrice.toFixed(2)}</span>
                                </ListItem>
                                <ListItem
                                    className="flex flex-row px-4"
                                    sx={{ justifyContent: 'space-between' }}
                                >
                                    <p>{t('cart.discount')}</p>
                                    <span className={discountAmount > 0 ? 'text-emerald-700 font-medium' : ''}>
                                        {discountAmount > 0
                                            ? `- $ ${discountAmount.toFixed(2)}`
                                            : '$ 0.00'}
                                    </span>
                                </ListItem>
                                <ListItem
                                    className="flex flex-row px-4"
                                    sx={{ justifyContent: 'space-between' }}
                                >
                                    <p className="font-semibold">{t('cart.total')}</p>
                                    <span className="font-semibold">$ {finalPrice.toFixed(2)}</span>
                                </ListItem>
                                <ListItem className="flex flex-col">
                                    <FinishOrderModal
                                        trigger={
                                            <Button
                                                variant="dark"
                                                className="w-full border rounded-full"
                                            >
                                                {t('cart.finishOrder')}
                                            </Button>
                                        }
                                    />
                                </ListItem>
                                <ListItem className="flex flex-col">
                                    <Link
                                        href="/"
                                        sx={{
                                            fontSize: '15px',
                                            color: 'grey',
                                            textDecoration: 'none',
                                            '&:hover': {
                                                color: 'lightgrey',
                                                textDecoration: 'none',
                                            },
                                        }}
                                    >
                                        {t('cart.keepShopping')} &gt;
                                    </Link>
                                </ListItem>
                            </ListGroupItem>
                        </div>
                    </List>
                </Box>
            </Stack>
        </Box>
    );
};
