import type {
    AppSetting,
    AppSettingType,
    AppSettingValueType,
} from '../interfaces/interfaces';
import { ApiUrls } from '../utils/ApiUrls';
import api from './api';

export interface AppSettingPayload {
    key: string;
    label: string;
    type: AppSettingType;
    value_type: AppSettingValueType;
    value: string | number | unknown[] | Record<string, unknown>;
    description?: string;
}

export async function getSettings(type?: AppSettingType): Promise<AppSetting[]> {
    const url = type
        ? `${ApiUrls.settings}?type=${encodeURIComponent(type)}`
        : ApiUrls.settings;
    return api.apiGet<AppSetting[]>(url);
}

export async function createSetting(payload: AppSettingPayload): Promise<AppSetting> {
    return api.apiPost<AppSetting>(ApiUrls.settings, payload);
}

export async function updateSetting(
    id: string | number,
    payload: Partial<AppSettingPayload>
): Promise<AppSetting> {
    const url = ApiUrls.updateSetting.replace(':id', id.toString());
    return api.apiPatch<AppSetting>(url, payload);
}

export async function deleteSetting(id: string | number): Promise<boolean> {
    try {
        await api.apiDelete(ApiUrls.deleteSetting, Number(id));
        return true;
    } catch (err) {
        console.error('Error deleting setting:', err);
        return false;
    }
}

export async function uploadSettingImage(file: File): Promise<{ url: string }> {
    const formData = new FormData();
    formData.append('image', file);
    return api.apiPost<{ url: string }>(ApiUrls.uploadSettingImage, formData);
}
