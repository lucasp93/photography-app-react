import type { Announcement, AnnouncementType } from '../interfaces/interfaces';
import { ApiUrls } from '../utils/ApiUrls';
import api from './api';

export interface AnnouncementInput {
    id?: string | number;
    text_en: string;
    text_es: string;
    type: AnnouncementType;
    enabled: boolean;
}

export async function createAnnouncement(
    payload: AnnouncementInput,
): Promise<Announcement | null> {
    try {
        return await api.apiPost<Announcement>(ApiUrls.announcements, payload);
    } catch (err) {
        console.error('Error creating announcement:', err);
        return null;
    }
}

export async function updateAnnouncement(
    payload: AnnouncementInput,
): Promise<Announcement | null> {
    if (!payload.id) return null;
    const url = ApiUrls.updateAnnouncement.replace(':id', String(payload.id));
    try {
        return await api.apiPut<Announcement>(url, payload);
    } catch (err) {
        console.error('Error updating announcement:', err);
        return null;
    }
}

export async function toggleAnnouncementEnabled(
    id: string | number,
    enabled: boolean,
): Promise<Announcement | null> {
    const url = ApiUrls.updateAnnouncement.replace(':id', String(id));
    try {
        return await api.apiPatch<Announcement>(url, { enabled });
    } catch (err) {
        console.error('Error toggling announcement:', err);
        return null;
    }
}

export async function deleteAnnouncement(id: string | number): Promise<boolean> {
    try {
        await api.apiDelete(ApiUrls.deleteAnnouncement, Number(id));
        return true;
    } catch (err) {
        console.error('Error deleting announcement:', err);
        return false;
    }
}
