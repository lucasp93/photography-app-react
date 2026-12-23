import { useCallback, useEffect, useState } from 'react';
import type { AppSetting, AppSettingType } from '../interfaces/interfaces';
import { getSettings } from '../services/settingsService';

const SETTINGS_UPDATED_EVENT = 'app-settings-updated';

const cache = new Map<AppSettingType, AppSetting[]>();
const inFlight = new Map<AppSettingType, Promise<AppSetting[]>>();

export function notifyAppSettingsUpdated(type?: AppSettingType): void {
    if (type) {
        cache.delete(type);
        inFlight.delete(type);
    } else {
        cache.clear();
        inFlight.clear();
    }
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(SETTINGS_UPDATED_EVENT));
    }
}

export function fetchSettingsByType(type: AppSettingType): Promise<AppSetting[]> {
    const cached = cache.get(type);
    if (cached) {
        return Promise.resolve(cached);
    }
    const existing = inFlight.get(type);
    if (existing) {
        return existing;
    }

    const request = getSettings(type)
        .then((data) => {
            const list = Array.isArray(data) ? data : [];
            cache.set(type, list);
            return list;
        })
        .catch(() => [])
        .finally(() => {
            inFlight.delete(type);
        });

    inFlight.set(type, request);
    return request;
}

export function getSettingValue<T>(
    settings: AppSetting[],
    key: string,
    fallback: T
): T {
    const found = settings.find((item) => item.key === key);
    if (!found || found.value === undefined || found.value === null) {
        return fallback;
    }
    return found.value as T;
}

export function useAppSettings(type: AppSettingType) {
    const [settings, setSettings] = useState<AppSetting[]>(
        () => cache.get(type) ?? []
    );

    const load = useCallback(async () => {
        const data = await fetchSettingsByType(type);
        setSettings(data);
    }, [type]);

    useEffect(() => {
        let active = true;
        fetchSettingsByType(type).then((data) => {
            if (active) {
                setSettings(data);
            }
        });

        const handleRefresh = () => {
            load();
        };

        window.addEventListener(SETTINGS_UPDATED_EVENT, handleRefresh);
        return () => {
            active = false;
            window.removeEventListener(SETTINGS_UPDATED_EVENT, handleRefresh);
        };
    }, [type, load]);

    const getValue = useCallback(
        <T,>(key: string, fallback: T): T =>
            getSettingValue<T>(settings, key, fallback),
        [settings]
    );

    return { settings, getValue };
}
