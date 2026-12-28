import type { UserReview, UserReviewSummary } from '../interfaces/interfaces';
import { ApiUrls } from '../utils/ApiUrls';
import api from './api';

export interface CreateReviewPayload {
    album: number | string;
    photo: number | string;
    rating: number;
    comment: string;
}

export async function getReviews(): Promise<UserReview[]> {
    return api.apiGet<UserReview[]>(ApiUrls.reviews);
}

export async function getReviewsSummary(): Promise<UserReviewSummary> {
    return api.apiGet<UserReviewSummary>(ApiUrls.reviewsSummary);
}

export async function getMyReview(): Promise<UserReview | null> {
    return api.apiGet<UserReview | null>(ApiUrls.myReview);
}

export async function createReview(
    payload: CreateReviewPayload
): Promise<UserReview> {
    return api.apiPost<UserReview>(ApiUrls.reviews, payload);
}
