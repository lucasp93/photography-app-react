import type {
    Reservation,
    ReservationAvailability,
    ReservationMonthAvailability,
    ReservationType,
} from '../interfaces/interfaces';
import { ApiUrls } from '../utils/ApiUrls';
import api from './api';

export interface CreateReservationPayload {
    reservation_type: ReservationType;
    event_type: string;
    date: string;
    start_time?: string;
    description: string;
}

export async function getReservations(): Promise<Reservation[]> {
    return api.apiGet<Reservation[]>(ApiUrls.reservations);
}

export async function getMyReservations(): Promise<Reservation[]> {
    return api.apiGet<Reservation[]>(ApiUrls.myReservations);
}

export async function getReservationAvailability(
    date: string
): Promise<ReservationAvailability> {
    return api.apiGet<ReservationAvailability>(
        `${ApiUrls.reservationAvailability}?date=${encodeURIComponent(date)}`
    );
}

export async function getMonthAvailability(
    month: string
): Promise<ReservationMonthAvailability> {
    return api.apiGet<ReservationMonthAvailability>(
        `${ApiUrls.reservationAvailability}?month=${encodeURIComponent(month)}`
    );
}

export async function createReservation(
    payload: CreateReservationPayload
): Promise<Reservation> {
    return api.apiPost<Reservation>(ApiUrls.reservations, payload);
}

export async function cancelReservation(
    id: number | string,
    reason: string
): Promise<Reservation> {
    const url = ApiUrls.cancelReservation.replace(':id', String(id));
    return api.apiPost<Reservation>(url, { reason });
}
