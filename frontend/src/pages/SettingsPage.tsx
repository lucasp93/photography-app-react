import React, { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SETTING_TYPES } from '../constants/app.constant';
import type {
    AppSetting,
    AppSettingType,
    AppSettingValueType,
    BrandItem,
} from '../interfaces/interfaces';
import {
    createSetting,
    deleteSetting,
    getSettings,
    updateSetting,
} from '../services/settingsService';
import { notifyAppSettingsUpdated } from '../hooks/useAppSettings';
import { BrandsSettingEditor } from '../components/BrandsSettingEditor';

const formatValueForInput = (setting: AppSetting): string => {
    if (setting.value_type === 'json') {
        return JSON.stringify(setting.value, null, 2);
    }
    return String(setting.value ?? '');
};

interface ParseSuccess {
    ok: true;
    value: AppSetting['value'];
    errorKey?: undefined;
}

interface ParseError {
    ok: false;
    value?: undefined;
    errorKey: string;
}

const parseInputValue = (
    rawValue: string,
    valueType: AppSettingValueType
): ParseSuccess | ParseError => {
    if (valueType === 'number') {
        const parsed = Number(rawValue);
        if (rawValue.trim() === '' || Number.isNaN(parsed)) {
            return { ok: false, errorKey: 'settingsPage.invalidNumber' };
        }
        return { ok: true, value: parsed };
    }
    if (valueType === 'json') {
        try {
            return { ok: true, value: JSON.parse(rawValue) };
        } catch {
            return { ok: false, errorKey: 'settingsPage.invalidJson' };
        }
    }
    return { ok: true, value: rawValue };
};

export const SettingsPage: React.FC = () => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<AppSettingType>(SETTING_TYPES[0]);
    const [settings, setSettings] = useState<AppSetting[]>([]);
    const [draftValues, setDraftValues] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState<boolean>(true);
    const [savingIds, setSavingIds] = useState<Record<string, boolean>>({});
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    // Create dialog state
    const [dialogOpen, setDialogOpen] = useState<boolean>(false);
    const [newKey, setNewKey] = useState<string>('');
    const [newLabel, setNewLabel] = useState<string>('');
    const [newType, setNewType] = useState<AppSettingType>(SETTING_TYPES[0]);
    const [newValueType, setNewValueType] = useState<AppSettingValueType>('string');
    const [newValue, setNewValue] = useState<string>('');
    const [newDescription, setNewDescription] = useState<string>('');
    const [creating, setCreating] = useState<boolean>(false);

    const fetchTabSettings = useCallback(
        async (tab: AppSettingType) => {
            setLoading(true);
            setErrorMessage(null);
            try {
                const data = await getSettings(tab);
                setSettings(data ?? []);
                const nextDrafts: Record<string, string> = {};
                for (const item of data ?? []) {
                    nextDrafts[String(item.id)] = formatValueForInput(item);
                }
                setDraftValues(nextDrafts);
            } catch (err) {
                console.error('Failed to load settings:', err);
                setSettings([]);
                setErrorMessage(t('settingsPage.loadError'));
            } finally {
                setLoading(false);
            }
        },
        [t]
    );

    useEffect(() => {
        fetchTabSettings(activeTab);
    }, [activeTab, fetchTabSettings]);

    const handleTabChange = (
        _event: React.SyntheticEvent,
        newValue: AppSettingType
    ) => {
        setSuccessMessage(null);
        setErrorMessage(null);
        setActiveTab(newValue);
    };

    const handleDraftChange = (id: string, value: string) => {
        setDraftValues((prev) => ({ ...prev, [id]: value }));
    };

    const handleSaveSetting = async (setting: AppSetting) => {
        const keyId = String(setting.id);
        const rawDraft = draftValues[keyId] ?? '';
        const parsed = parseInputValue(rawDraft, setting.value_type);

        setSuccessMessage(null);
        setErrorMessage(null);

        if (parsed.ok === false) {
            setErrorMessage(t(parsed.errorKey));
            return;
        }

        setSavingIds((prev) => ({ ...prev, [keyId]: true }));
        try {
            const updated = await updateSetting(setting.id, { value: parsed.value });
            setSettings((prev) =>
                prev.map((item) => (String(item.id) === keyId ? updated : item))
            );
            setDraftValues((prev) => ({
                ...prev,
                [keyId]: formatValueForInput(updated),
            }));
            setSuccessMessage(
                t('settingsPage.saveSuccess', { label: setting.label })
            );
            notifyAppSettingsUpdated(setting.type);
        } catch (err) {
            console.error('Failed to save setting:', err);
            setErrorMessage(t('settingsPage.saveError'));
        } finally {
            setSavingIds((prev) => {
                const next = { ...prev };
                delete next[keyId];
                return next;
            });
        }
    };

    const handleSaveBrands = async (
        setting: AppSetting,
        nextBrands: BrandItem[]
    ) => {
        const keyId = String(setting.id);
        setSuccessMessage(null);
        setErrorMessage(null);
        setSavingIds((prev) => ({ ...prev, [keyId]: true }));
        try {
            const updated = await updateSetting(setting.id, {
                value: nextBrands,
            });
            setSettings((prev) =>
                prev.map((item) => (String(item.id) === keyId ? updated : item))
            );
            setDraftValues((prev) => ({
                ...prev,
                [keyId]: formatValueForInput(updated),
            }));
            setSuccessMessage(
                t('settingsPage.saveSuccess', { label: setting.label })
            );
            notifyAppSettingsUpdated(setting.type);
        } catch (err) {
            console.error('Failed to save brands setting:', err);
            setErrorMessage(t('settingsPage.saveError'));
        } finally {
            setSavingIds((prev) => {
                const next = { ...prev };
                delete next[keyId];
                return next;
            });
        }
    };

    const handleDeleteSetting = async (setting: AppSetting) => {
        setSuccessMessage(null);
        setErrorMessage(null);
        const ok = await deleteSetting(setting.id);
        if (ok) {
            setSettings((prev) =>
                prev.filter((item) => String(item.id) !== String(setting.id))
            );
            notifyAppSettingsUpdated(setting.type);
        } else {
            setErrorMessage(t('settingsPage.deleteError'));
        }
    };

    const openCreateDialog = () => {
        setNewKey('');
        setNewLabel('');
        setNewType(activeTab);
        setNewValueType('string');
        setNewValue('');
        setNewDescription('');
        setErrorMessage(null);
        setDialogOpen(true);
    };

    const handleCreateSetting = async (e: React.FormEvent) => {
        e.preventDefault();
        setSuccessMessage(null);
        setErrorMessage(null);

        const parsed = parseInputValue(newValue, newValueType);
        if (parsed.ok === false) {
            setErrorMessage(t(parsed.errorKey));
            return;
        }

        setCreating(true);
        try {
            await createSetting({
                key: newKey.trim(),
                label: newLabel.trim(),
                type: newType,
                value_type: newValueType,
                value: parsed.value,
                description: newDescription.trim(),
            });
            setDialogOpen(false);
            setSuccessMessage(t('settingsPage.createSuccess'));
            notifyAppSettingsUpdated(newType);
            if (newType === activeTab) {
                await fetchTabSettings(activeTab);
            } else {
                setActiveTab(newType);
            }
        } catch (err) {
            console.error('Failed to create setting:', err);
            setErrorMessage(t('settingsPage.createError'));
        } finally {
            setCreating(false);
        }
    };

    return (
        <div className="container py-4">
            <Box className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                <Typography variant="h5" component="h1" className="font-semibold">
                    {t('settingsPage.title')}
                </Typography>
                <Button variant="contained" onClick={openCreateDialog}>
                    {t('settingsPage.addSetting')}
                </Button>
            </Box>

            {successMessage && (
                <Alert severity="success" className="mb-3" onClose={() => setSuccessMessage(null)}>
                    {successMessage}
                </Alert>
            )}
            {errorMessage && (
                <Alert severity="error" className="mb-3" onClose={() => setErrorMessage(null)}>
                    {errorMessage}
                </Alert>
            )}

            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
                <Tabs
                    value={activeTab}
                    onChange={handleTabChange}
                    variant="scrollable"
                    scrollButtons="auto"
                    aria-label={t('settingsPage.title')}
                >
                    {SETTING_TYPES.map((type) => (
                        <Tab
                            key={type}
                            value={type}
                            label={t(`settingsPage.tabs.${type}`)}
                        />
                    ))}
                </Tabs>
            </Box>

            {loading ? (
                <Box className="flex justify-center py-10">
                    <CircularProgress />
                </Box>
            ) : settings.length === 0 ? (
                <Alert severity="info">{t('settingsPage.noSettings')}</Alert>
            ) : (
                <div className="flex flex-col gap-3">
                    {settings.map((setting) => {
                        const keyId = String(setting.id);
                        const initialFormatted = formatValueForInput(setting);
                        const currentDraft = draftValues[keyId] ?? initialFormatted;
                        const isDirty = currentDraft !== initialFormatted;
                        const isSaving = Boolean(savingIds[keyId]);
                        console.log('setting: ', setting)
                        if (setting.key === 'brands') {
                            return (
                                <BrandsSettingEditor
                                    key={setting.id}
                                    setting={setting}
                                    onSave={handleSaveBrands}
                                    isSaving={isSaving}
                                />
                            );
                        }

                        return (
                            <Card key={setting.id} variant="outlined">
                                <CardContent className="flex flex-col gap-2">
                                    <Box className="flex items-start justify-between gap-2 flex-wrap">
                                        <Box>
                                            <Box className="flex items-center gap-2 flex-wrap">
                                                <Typography
                                                    variant="subtitle1"
                                                    component="h2"
                                                    className="font-semibold"
                                                >
                                                    {setting.label}
                                                </Typography>
                                                <Chip
                                                    label={setting.key}
                                                    size="small"
                                                    variant="outlined"
                                                />
                                                <Chip
                                                    label={t(
                                                        `settingsPage.valueTypes.${setting.value_type}`
                                                    )}
                                                    size="small"
                                                />
                                            </Box>
                                            {setting.description && (
                                                <Typography
                                                    variant="body2"
                                                    color="text.secondary"
                                                    className="mt-1"
                                                >
                                                    {setting.description}
                                                </Typography>
                                            )}
                                        </Box>
                                        <IconButton
                                            size="small"
                                            color="error"
                                            aria-label={`${t('adminPage.action.delete')} ${setting.label}`}
                                            onClick={() => handleDeleteSetting(setting)}
                                        >
                                            <Trash2 size={16} />
                                        </IconButton>
                                    </Box>

                                    <TextField
                                        fullWidth
                                        size="small"
                                        type={
                                            setting.value_type === 'number'
                                                ? 'number'
                                                : 'text'
                                        }
                                        multiline={setting.value_type === 'json'}
                                        minRows={setting.value_type === 'json' ? 3 : 1}
                                        maxRows={12}
                                        value={currentDraft}
                                        onChange={(e) =>
                                            handleDraftChange(keyId, e.target.value)
                                        }
                                        slotProps={{
                                            input: {
                                                'aria-label': setting.label,
                                                sx:
                                                    setting.value_type === 'json'
                                                        ? {
                                                            fontFamily: 'monospace',
                                                            fontSize: '0.85rem',
                                                        }
                                                        : undefined,
                                            },
                                        }}
                                    />

                                    <Box className="flex justify-end gap-2">
                                        <Button
                                            size="small"
                                            variant="text"
                                            disabled={!isDirty || isSaving}
                                            onClick={() =>
                                                handleDraftChange(
                                                    keyId,
                                                    initialFormatted
                                                )
                                            }
                                        >
                                            {t('settingsPage.reset')}
                                        </Button>
                                        <Button
                                            size="small"
                                            variant="contained"
                                            disabled={!isDirty || isSaving}
                                            onClick={() => handleSaveSetting(setting)}
                                        >
                                            {isSaving
                                                ? t('settingsPage.saving')
                                                : t('settingsPage.save')}
                                        </Button>
                                    </Box>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            <Dialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                fullWidth
                maxWidth="sm"
            >
                <form onSubmit={handleCreateSetting}>
                    <DialogTitle>{t('settingsPage.addSetting')}</DialogTitle>
                    <DialogContent className="flex flex-col gap-3 pt-2">
                        <TextField
                            label={t('settingsPage.key')}
                            value={newKey}
                            onChange={(e) => setNewKey(e.target.value)}
                            required
                            size="small"
                            margin="dense"
                            fullWidth
                        />
                        <TextField
                            label={t('settingsPage.label')}
                            value={newLabel}
                            onChange={(e) => setNewLabel(e.target.value)}
                            required
                            size="small"
                            fullWidth
                        />
                        <Box className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <TextField
                                select
                                label={t('settingsPage.type')}
                                value={newType}
                                onChange={(e) =>
                                    setNewType(e.target.value as AppSettingType)
                                }
                                size="small"
                                fullWidth
                            >
                                {SETTING_TYPES.map((type) => (
                                    <MenuItem key={type} value={type}>
                                        {t(`settingsPage.tabs.${type}`)}
                                    </MenuItem>
                                ))}
                            </TextField>
                            <TextField
                                select
                                label={t('settingsPage.valueType')}
                                value={newValueType}
                                onChange={(e) =>
                                    setNewValueType(
                                        e.target.value as AppSettingValueType
                                    )
                                }
                                size="small"
                                fullWidth
                            >
                                <MenuItem value="string">
                                    {t('settingsPage.valueTypes.string')}
                                </MenuItem>
                                <MenuItem value="number">
                                    {t('settingsPage.valueTypes.number')}
                                </MenuItem>
                                <MenuItem value="json">
                                    {t('settingsPage.valueTypes.json')}
                                </MenuItem>
                            </TextField>
                        </Box>
                        <TextField
                            label={t('settingsPage.value')}
                            value={newValue}
                            onChange={(e) => setNewValue(e.target.value)}
                            type={newValueType === 'number' ? 'number' : 'text'}
                            multiline={newValueType === 'json'}
                            minRows={newValueType === 'json' ? 3 : 1}
                            required
                            size="small"
                            fullWidth
                        />
                        <TextField
                            label={t('settingsPage.description')}
                            value={newDescription}
                            onChange={(e) => setNewDescription(e.target.value)}
                            size="small"
                            fullWidth
                        />
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={() => setDialogOpen(false)}>
                            {t('settingsPage.cancel')}
                        </Button>
                        <Button type="submit" variant="contained" disabled={creating}>
                            {creating
                                ? t('settingsPage.saving')
                                : t('settingsPage.save')}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>
        </div>
    );
};

export default SettingsPage;
