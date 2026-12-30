// Database interfaces
export interface Album {
    id: string | number;
    name: string;
    event: string;
    author: string;
    cover_photo_url?: string | null;
}

export interface PhotoSummary {
    id: string | number;
    name: string;
    author: string;
    url: string;
    size?: string;
    album_name?: string;
    album_author?: string;
}

export interface PhotoCreateInput {
    name: string;
    author: string;
    featured: boolean;
    url: string;
    album_id: string | number;
    size?: string;
}
export interface PhotoFormPayload {
    name: string;
    url: string;
    author: string;
    album: string | undefined;
    featured: boolean;
}

export interface Photo extends PhotoSummary {
    featured: boolean;
    is_favorited?: boolean;
    album?: Album | null;
    album_id?: string | number;
}

export type AnnouncementType = 'discount' | 'delivery' | 'promotion' | 'info';

export type AppSettingType = 'orders' | 'albums' | 'users' | 'contact' | 'brands';
export type AppSettingValueType = 'string' | 'number' | 'json';

export interface AppSetting {
    id: string | number;
    key: string;
    label: string;
    type: AppSettingType;
    value_type: AppSettingValueType;
    value: string | number | unknown[] | Record<string, unknown>;
    description?: string;
    created_at?: string;
    updated_at?: string;
}

export interface BrandItem {
    id: string;
    name: string;
    image_url: string;
    link_url: string;
}

export interface UserReview {
    id: number;
    user: number;
    user_name: string;
    album: number;
    album_name: string;
    photo: number;
    photo_name: string;
    photo_url: string;
    rating: number;
    comment: string;
    created_at?: string;
    updated_at?: string;
}

export interface UserReviewSummary {
    count: number;
    average_rating: number;
}

export type ReservationType = 'meeting' | 'event';
export type ReservationStatus = 'confirmed' | 'cancelled';

export interface Reservation {
    id: number;
    user: number;
    user_name: string;
    user_email: string;
    reservation_type: ReservationType;
    event_type: string;
    date: string;
    start_time: string;
    end_time: string;
    description: string;
    status: ReservationStatus;
    cancellation_reason: string;
    cancelled_by: string;
    created_at?: string;
    updated_at?: string;
}

export interface ReservationAvailability {
    date: string;
    full_day_booked: boolean;
    booked_hours: string[];
}

export interface ReservationMonthAvailability {
    month: string;
    event_dates: string[];
    meeting_dates: string[];
}

export interface Announcement {
    id: string | number;
    text_en: string;
    text_es: string;
    type: AnnouncementType;
    enabled: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface Discount {
    id: string | number;
    code: string;
    percentage: number;
    max_uses: number;
    uses_left: number;
    status: 'unused' | 'used';
    expires_at?: string | null;
    is_expired?: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface AppliedDiscount {
    id: string | number;
    code: string;
    percentage: number;
}

export interface Order {
    id: string | number;
    user?: number | string | null;
    discount?: number | string | null;
    discount_code?: string | null;
    discount_percentage?: number | null;
    order_number: string;
    client_name: string;
    client_contact: string;
    client_email: string;
    created_at: Date;
    price: number;
    status: string;
    photos: Photo[];
}

export interface UserProfile {
    id: string | number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    role: string;
    last_login?: string;
}

export interface UserCreateInput extends Omit<UserProfile, 'id' | 'last_login'> {
    id?: string | number;
    password: string;
    last_login?: string;
}

export interface User extends UserProfile {
    password?: string;
}

// Others
export interface AppFooterProps {
    name: string;
}

export interface EmailProps {
    name: string;
    subject: string;
    email: string;
    message: string;
}

export interface ChatMessage {
    role: 'user' | 'model';
    text: string;
}
