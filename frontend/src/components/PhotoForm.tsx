import React, { useCallback, useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Form from 'react-bootstrap/Form';
import api from '../services/api';
import { ApiUrls } from '../utils/ApiUrls';
import type { Album, PhotoFormPayload } from '../interfaces/interfaces';
import Button from 'react-bootstrap/Button';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';
import { ImageSourceField, MAX_IMAGE_SIZE_BYTES } from './ImageSourceFile';

export interface PhotoFormProps {
    action: string;
    fetchAlbum?: (albumId?: string) => Promise<Album>;
    onSubmitPhoto?: (
        action: string,
        payload: PhotoFormPayload | FormData,
    ) => Promise<unknown>;
}

const defaultFetchAlbum = (albumId?: string): Promise<Album> => {
    const url = albumId ? ApiUrls.getAlbum.replace(':id', albumId) : ApiUrls.getAlbum;
    return api.apiGet<Album>(url);
};

const defaultSubmitPhoto = (
    action: string,
    payload: PhotoFormPayload | FormData,
): Promise<unknown> => {
    const url = action === 'create' ? ApiUrls.createPhoto : ApiUrls.updatePhoto;
    return action === 'create' ? api.apiPost(url, payload) : api.apiPut(url, payload);
};

export const PhotoForm: React.FC<PhotoFormProps> = ({
    action,
    fetchAlbum = defaultFetchAlbum,
    onSubmitPhoto = defaultSubmitPhoto,
}) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { album_id: urlEvent } = useParams<{ album_id?: string }>();
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [albumTarget, setAlbumTarget] = useState<Album | null>(null);
    const [author, setAuthor] = useState<string>('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError(null);
        const formData = new FormData(e.currentTarget);

        const imageEntry = formData.get('image');
        const imageFile =
            selectedFile ??
            (imageEntry instanceof File && imageEntry.size > 0 ? imageEntry : null);

        let submission: PhotoFormPayload | FormData;

        if (imageFile) {
            if (imageFile.size > MAX_IMAGE_SIZE_BYTES) {
                setError(t('adminPage.placeholders.fileTooLarge'));
                return;
            }
            const uploadData = new FormData();
            uploadData.append('name', String(formData.get('name') ?? ''));
            uploadData.append('author', String(formData.get('author') ?? ''));
            if (urlEvent) {
                uploadData.append('album', urlEvent);
            }
            uploadData.append(
                'featured',
                String(Boolean(formData.get('featured') ?? false)),
            );
            uploadData.append('image', imageFile);
            submission = uploadData;
        } else {
            submission = {
                name: String(formData.get('name') ?? ''),
                url: String(formData.get('url') ?? ''),
                author: String(formData.get('author') ?? ''),
                album: urlEvent,
                featured: Boolean(formData.get('featured') ?? false),
            };
        }

        setIsSubmitting(true);
        try {
            await onSubmitPhoto(action, submission);
            navigate(`/albums/${urlEvent}`);
        } catch (err) {
            console.error('Error creating album:', err);
            setError(`Photo creation failed: ${err}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const fetchAlbumData = useCallback(async () => {
        try {
            const data = await fetchAlbum(urlEvent);
            setAlbumTarget(data);
            setAuthor((prev) => prev || data.author || '');
        } catch {
            setError(`Failed to fetch album with ID: ${urlEvent}`);
        }
    }, [urlEvent, fetchAlbum]);

    useEffect(() => {
        fetchAlbumData();
    }, [fetchAlbumData]);

    return (
        <div className="flex flex-col items-center justify-center flex-1 w-full px-4 py-6">
            {error && (
                <Alert severity="error" className="mb-3 w-full max-w-3xl">
                    {error}
                </Alert>
            )}
            <Form
                className="w-full max-w-3xl bg-gray-400/50 border-solid rounded-md p-8 shadow-md"
                onSubmit={handleSubmit}
            >
                <p className="text-neutral-600 text-2xl font-bold mb-2">
                    {t('items.addPhoto')}
                </p>
                <Form.Group className="mb-3" controlId="formBasicAlbum">
                    <Form.Label>{t('adminPage.album')}</Form.Label>
                    <Form.Control
                        type="text"
                        placeholder={t('adminPage.placeholders.enterAlbum')}
                        name="album"
                        disabled
                        value={albumTarget?.name ?? ''}
                    />
                </Form.Group>
                <Form.Group className="mb-3" controlId="formBasicName">
                    <Form.Control
                        type="text"
                        placeholder={t('adminPage.placeholders.enterName')}
                        name="name"
                        required
                    />
                </Form.Group>
                <Form.Group className="mb-3" controlId="formBasicAuthor">
                    <Form.Control
                        type="text"
                        placeholder={t('adminPage.placeholders.enterAuthor')}
                        name="author"
                        value={author}
                        onChange={(e) => setAuthor(e.target.value)}
                        required
                    />
                </Form.Group>
                <Form.Group className="mb-3" controlId="formBasicSource">
                    <ImageSourceField
                        onFileChange={setSelectedFile}
                        onValidationError={setError}
                    />
                </Form.Group>
                <Form.Group
                    className="mb-3 flex flex-row justify-start"
                    controlId="formBasicFeatured"
                >
                    <Form.Label>{t('adminPage.featured')}</Form.Label>
                    <Form.Check
                        className="ml-2"
                        type="checkbox"
                        name="featured"
                        defaultChecked={false}
                    />
                </Form.Group>
                <Button variant="primary" type="submit" disabled={isSubmitting}>
                    {isSubmitting
                        ? t('adminPage.action.saving')
                        : t('adminPage.action.submit')}
                </Button>
            </Form>
        </div>
    );
};
