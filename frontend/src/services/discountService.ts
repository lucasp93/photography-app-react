import type { Discount } from '../interfaces/interfaces';
import { ApiUrls } from '../utils/ApiUrls';
import api from './api';

export interface DiscountInput {
    id?: string | number;
    code: string;
    percentage: number;
    max_uses: number;
    uses_left?: number;
    expires_at?: string | null;
}

export interface SendDiscountEmailPayload {
    user_ids: number[];
    discount_ids?: number[];
    subject: string;
    message: string;
    send_at?: string | null;
}

export interface SendDiscountEmailResponse {
    detail: string;
    recipients_count: number;
    scheduled_for: string | null;
}

export function generateDiscountCode(
    percentage?: number,
    existingCodes: Iterable<string> = [],
): string {
    const existingSet = new Set(
        Array.from(existingCodes, (c) => c.trim().toUpperCase()),
    );
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const prefix =
        percentage && percentage >= 1 && percentage <= 100
            ? `SAVE${percentage}`
            : 'PROMO';

    for (let attempt = 0; attempt < 50; attempt += 1) {
        let suffix = '';
        for (let i = 0; i < 6; i += 1) {
            suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
        }
        const candidate = `${prefix}-${suffix}`;
        if (!existingSet.has(candidate)) {
            return candidate;
        }
    }

    return `${prefix}-${Date.now().toString(36).toUpperCase()}`;
}

export async function createDiscount(payload: DiscountInput): Promise<Discount | null> {
    try {
        return await api.apiPost<Discount>(ApiUrls.discounts, payload);
    } catch (err) {
        console.error('Error creating discount:', err);
        return null;
    }
}

export async function updateDiscount(payload: DiscountInput): Promise<Discount | null> {
    if (!payload.id) return null;
    const url = ApiUrls.updateDiscount.replace(':id', String(payload.id));
    try {
        return await api.apiPut<Discount>(url, payload);
    } catch (err) {
        console.error('Error updating discount:', err);
        return null;
    }
}

export async function deleteDiscount(discountId: string | number): Promise<boolean> {
    try {
        await api.apiDelete(ApiUrls.deleteDiscount, Number(discountId));
        return true;
    } catch (err) {
        console.error('Error deleting discount:', err);
        return false;
    }
}

export async function sendDiscountEmail(
    payload: SendDiscountEmailPayload,
): Promise<SendDiscountEmailResponse> {
    return api.apiPost<SendDiscountEmailResponse>(
        ApiUrls.sendDiscountEmail,
        payload,
    );
}
