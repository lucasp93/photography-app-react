import React, { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { AppSetting, BrandItem } from '../interfaces/interfaces';
import { uploadSettingImage } from '../services/settingsService';
import { ImageSourceField } from './ImageSourceFile';

interface BrandsSettingEditorProps {
    setting: AppSetting;
    onSave: (setting: AppSetting, nextBrands: BrandItem[]) => Promise<void>;
    isSaving?: boolean;
}

export const BrandsSettingEditor: React.FC<BrandsSettingEditorProps> = ({
    setting,
    onSave,
    isSaving = false,
}) => {
    const { t } = useTranslation();
    const brands: BrandItem[] = Array.isArray(setting.value)
        ? (setting.value as BrandItem[])
        : [];

    const [editingId, setEditingId] = useState<string | null>(null);
    const [existingImageUrl, setExistingImageUrl] = useState<string>('');
    const [name, setName] = useState<string>('');
    const [linkUrl, setLinkUrl] = useState<string>('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [fileError, setFileError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [uploading, setUploading] = useState<boolean>(false);
    const [sourceKey, setSourceKey] = useState<number>(0);

    const resetForm = () => {
        setEditingId(null);
        setExistingImageUrl('');
        setName('');
        setLinkUrl('');
        setSelectedFile(null);
        setFileError(null);
        setFormError(null);
        setSourceKey((prev) => prev + 1);
    };

    const handleStartEdit = (brand: BrandItem) => {
        setEditingId(brand.id);
        setExistingImageUrl(brand.image_url);
        setName(brand.name);
        setLinkUrl(brand.link_url);
        setSelectedFile(null);
        setFileError(null);
        setFormError(null);
        setSourceKey((prev) => prev + 1);
    };

    const handleSubmitBrand = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setFormError(null);

        const trimmedName = name.trim();
        const trimmedLink = linkUrl.trim();
        const formData = new FormData(e.currentTarget);
        const urlInput = String(formData.get('url') ?? '').trim();

        if (!trimmedName || !trimmedLink) {
            setFormError(t('settingsPage.brands.requiredFields'));
            return;
        }
        if (fileError) {
            setFormError(fileError);
            return;
        }
        if (!selectedFile && !urlInput && !existingImageUrl) {
            setFormError(t('settingsPage.brands.imageRequired'));
            return;
        }

        setUploading(true);
        try {
            let finalImageUrl = urlInput || existingImageUrl;
            if (selectedFile) {
                const uploaded = await uploadSettingImage(selectedFile);
                finalImageUrl = uploaded.url;
            }

            if (editingId) {
                const nextBrands = brands.map((item) =>
                    item.id === editingId
                        ? {
                              ...item,
                              name: trimmedName,
                              image_url: finalImageUrl,
                              link_url: trimmedLink,
                          }
                        : item
                );
                await onSave(setting, nextBrands);
            } else {
                const newBrand: BrandItem = {
                    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                    name: trimmedName,
                    image_url: finalImageUrl,
                    link_url: trimmedLink,
                };
                await onSave(setting, [...brands, newBrand]);
            }

            resetForm();
        } catch (err) {
            console.error('Failed to save brand:', err);
            setFormError(t('settingsPage.brands.uploadError'));
        } finally {
            setUploading(false);
        }
    };

    const handleRemoveBrand = async (brandId: string) => {
        setFormError(null);
        if (editingId === brandId) {
            resetForm();
        }
        await onSave(
            setting,
            brands.filter((item) => item.id !== brandId)
        );
    };

    return (
        <Card variant="outlined">
            <CardContent className="flex flex-col gap-3">
                <Box>
                    <Box className="flex items-center gap-2 flex-wrap">
                        <Typography
                            variant="subtitle1"
                            component="h2"
                            className="font-semibold"
                        >
                            {setting.label}
                        </Typography>
                        <Chip label={setting.key} size="small" variant="outlined" />
                        <Chip
                            label={`${brands.length}`}
                            size="small"
                            color="primary"
                            variant="outlined"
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

                {formError && (
                    <Alert severity="error" onClose={() => setFormError(null)}>
                        {formError}
                    </Alert>
                )}

                {brands.length === 0 ? (
                    <Alert severity="info">
                        {t('settingsPage.brands.noBrands')}
                    </Alert>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {brands.map((brand) => (
                            <Box
                                key={brand.id}
                                className={`flex items-center gap-3 p-2.5 border rounded-lg bg-white ${
                                    editingId === brand.id
                                        ? 'border-blue-500'
                                        : 'border-neutral-200'
                                }`}
                            >
                                <img
                                    src={brand.image_url}
                                    alt={brand.name}
                                    className="h-12 w-16 object-contain rounded shrink-0 bg-neutral-50 p-1"
                                />
                                <Box className="min-w-0 flex-1">
                                    <Typography
                                        variant="body2"
                                        className="font-medium truncate"
                                        title={brand.name}
                                    >
                                        {brand.name}
                                    </Typography>
                                    <a
                                        href={brand.link_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline truncate max-w-full"
                                    >
                                        <span className="truncate">{brand.link_url}</span>
                                        <ExternalLink size={12} className="shrink-0" />
                                    </a>
                                </Box>
                                <Box className="flex items-center gap-1">
                                    <IconButton
                                        size="small"
                                        color="primary"
                                        disabled={isSaving || uploading}
                                        aria-label={`${t('adminPage.action.edit')} ${brand.name}`}
                                        onClick={() => handleStartEdit(brand)}
                                    >
                                        <Pencil size={15} />
                                    </IconButton>
                                    <IconButton
                                        size="small"
                                        color="error"
                                        disabled={isSaving || uploading}
                                        aria-label={`${t('adminPage.action.delete')} ${brand.name}`}
                                        onClick={() => handleRemoveBrand(brand.id)}
                                    >
                                        <Trash2 size={15} />
                                    </IconButton>
                                </Box>
                            </Box>
                        ))}
                    </div>
                )}

                <form
                    onSubmit={handleSubmitBrand}
                    className="flex flex-col gap-3 pt-2 border-t border-neutral-200"
                >
                    <Typography variant="subtitle2" className="font-semibold">
                        {editingId
                            ? t('settingsPage.brands.editTitle')
                            : t('settingsPage.brands.addTitle')}
                    </Typography>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <TextField
                            size="small"
                            label={t('settingsPage.brands.name')}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            fullWidth
                        />
                        <TextField
                            size="small"
                            type="url"
                            label={t('settingsPage.brands.linkUrl')}
                            placeholder="https://example.com"
                            value={linkUrl}
                            onChange={(e) => setLinkUrl(e.target.value)}
                            required
                            fullWidth
                        />
                    </div>
                    <Box>
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            className="block mb-1"
                        >
                            {t('settingsPage.brands.imageLabel')}
                        </Typography>
                        {editingId && existingImageUrl && (
                            <Box className="flex items-center gap-2 mb-2">
                                <img
                                    src={existingImageUrl}
                                    alt={name}
                                    className="h-10 w-14 object-contain rounded bg-neutral-50 border border-neutral-200 p-1"
                                />
                                <Typography variant="caption" color="text.secondary">
                                    {t('settingsPage.brands.keepImageHint')}
                                </Typography>
                            </Box>
                        )}
                        <ImageSourceField
                            key={sourceKey}
                            onFileChange={setSelectedFile}
                            onValidationError={setFileError}
                            required={!editingId}
                        />
                    </Box>
                    <Box className="flex justify-end gap-2">
                        {editingId && (
                            <Button
                                type="button"
                                variant="text"
                                size="small"
                                disabled={uploading || isSaving}
                                onClick={resetForm}
                            >
                                {t('settingsPage.cancel')}
                            </Button>
                        )}
                        <Button
                            type="submit"
                            variant="contained"
                            size="small"
                            disabled={uploading || isSaving}
                        >
                            {uploading || isSaving
                                ? t('settingsPage.saving')
                                : editingId
                                ? t('settingsPage.brands.updateButton')
                                : t('settingsPage.brands.addButton')}
                        </Button>
                    </Box>
                </form>
            </CardContent>
        </Card>
    );
};
