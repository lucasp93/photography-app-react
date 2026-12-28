import React, { useEffect, useState } from 'react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import LinkIcon from '@mui/icons-material/Link';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import Form from 'react-bootstrap/Form';
import { useTranslation } from 'react-i18next';

export const MAX_IMAGE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export interface ImageSourceFieldProps {
    onFileChange?: (file: File | null) => void;
    onValidationError?: (message: string | null) => void;
    required?: boolean;
}

export const ImageSourceField: React.FC<ImageSourceFieldProps> = ({
    onFileChange,
    onValidationError,
    required = true,
}) => {
    const [fieldType, setFieldType] = useState<'url' | 'file'>('url');
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const { t } = useTranslation();

    useEffect(() => {
        return () => {
            if (previewUrl && typeof URL.revokeObjectURL === 'function') {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const clearPreview = () => {
        if (previewUrl && typeof URL.revokeObjectURL === 'function') {
            URL.revokeObjectURL(previewUrl);
        }
        setPreviewUrl(null);
    };

    const handleFormatChange = (
        _event: React.MouseEvent<HTMLElement>,
        newFieldType: 'url' | 'file' | null,
    ) => {
        if (newFieldType !== null) {
            clearPreview();
            onFileChange?.(null);
            onValidationError?.(null);
            setFieldType(newFieldType);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        clearPreview();
        const file = e.target.files?.[0];
        if (!file) {
            onFileChange?.(null);
            onValidationError?.(null);
            return;
        }
        if (file.size > MAX_IMAGE_SIZE_BYTES) {
            onFileChange?.(null);
            onValidationError?.(t('adminPage.placeholders.fileTooLarge'));
            e.target.value = '';
            return;
        }
        onFileChange?.(file);
        onValidationError?.(null);
        if (typeof URL.createObjectURL === 'function') {
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    return (
        <div className="flex flex-col items-start gap-2">
            <ToggleButtonGroup
                value={fieldType}
                exclusive
                size="small"
                onChange={handleFormatChange}
                aria-label="Image source format"
                className="bg-white rounded"
            >
                <ToggleButton
                    value="url"
                    aria-label={t('adminPage.placeholders.imageSourceUrl')}
                    title={t('adminPage.placeholders.imageSourceUrl')}
                >
                    <LinkIcon fontSize="small" />
                </ToggleButton>
                <ToggleButton
                    value="file"
                    aria-label={t('adminPage.placeholders.imageSourceFile')}
                    title={t('adminPage.placeholders.imageSourceFile')}
                >
                    <CloudUploadIcon fontSize="small" />
                </ToggleButton>
            </ToggleButtonGroup>
            <Form.Group className="w-full">
                {fieldType === 'url' ? (
                    <Form.Control
                        key="url-input"
                        type="text"
                        placeholder={t('adminPage.placeholders.enterUrl')}
                        name="url"
                        required={required}
                    />
                ) : (
                    <Form.Control
                        key="file-input"
                        type="file"
                        name="image"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleFileChange}
                        required={required}
                    />
                )}
            </Form.Group>
            {fieldType === 'file' && previewUrl && (
                <img
                    src={previewUrl}
                    alt="Selected preview"
                    className="mt-1 max-h-48 rounded-md object-contain shadow-sm"
                />
            )}
        </div>
    );
};
