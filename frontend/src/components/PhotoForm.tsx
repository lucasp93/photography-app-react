import React, { useCallback, useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Form from 'react-bootstrap/Form';
import api from '../services/api';
import { ApiUrls } from '../utils/ApiUrls';
import type { Album } from '../interfaces/interfaces';
import Button from 'react-bootstrap/Button';
import type { PhotoFormPayload } from '../interfaces/interfaces';
import { useTranslation } from 'react-i18next';
import Alert from '@mui/material/Alert';

export interface PhotoFormProps {
    action: string;
    fetchAlbum?: (albumId?: string) => Promise<Album>;
    onSubmitPhoto?: (action: string, payload: PhotoFormPayload) => Promise<unknown>;
}

const defaultFetchAlbum = (albumId?: string): Promise<Album> => {
    const url = albumId ? ApiUrls.getAlbum.replace(':id', albumId) : ApiUrls.getAlbum;
    return api.apiGet<Album>(url);
};

const defaultSubmitPhoto = (action: string, payload: PhotoFormPayload): Promise<unknown> => {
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
    const [albumTarget, setAlbumTarget] = useState<Album | null>(null);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);

        const payload: PhotoFormPayload = {
            name: String(formData.get('name') ?? ''),
            url: String(formData.get('url') ?? ''),
            author: String(formData.get('author') ?? ''),
            album: urlEvent,
            featured: Boolean(formData.get('featured') ?? false),
        };

        try {
            await onSubmitPhoto(action, payload);
            navigate(`/albums/${urlEvent}`);
        } catch (err) {
            console.error('Error creating album:', err);
            setError(`Photo creation failed: ${err}`);
        }

    };

    const fetchAlbumData = useCallback(async () => {
        try {
            const data = await fetchAlbum(urlEvent);
            setAlbumTarget(data);
        } catch (err) {
            setError(`Failed to fetch album with ID: ${urlEvent}`);
        }
    }, [urlEvent, fetchAlbum]);

    useEffect(() => {
        fetchAlbumData();
    }, [fetchAlbumData]);

    { error && <Alert severity="error">{error}</Alert> }
    return (
        <div className="flex flex-col items-center justify-center flex-1 w-full px-4 py-6">
            {/* <h3 className="text-neutral-600 font-bold">{album?.name}</h3> */}
            <Form className="w-full max-w-3xl bg-gray-400/50 border-solid rounded-md p-8 shadow-md" onSubmit={handleSubmit}>
                <p className="text-neutral-600 text-2xl font-bold mb-2">{t('items.addPhoto')}</p>
                <Form.Group className="mb-3" controlId="formBasicEvent">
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
                    <Form.Control type="text" placeholder={t('adminPage.placeholders.enterName')} name="name" required />
                </Form.Group>
                <Form.Group className="mb-3" controlId="formBasicEvent">
                    <Form.Control
                        type="text"
                        placeholder={t('adminPage.placeholders.enterAuthor')}
                        name="author"
                        value={albumTarget?.author ?? ''}
                        required />
                </Form.Group>
                <Form.Group className="mb-3" controlId="formBasicEvent">
                    <Form.Control type="text" placeholder={t('adminPage.placeholders.enterUrl')} name="url" required />
                </Form.Group>
                <Form.Group className="mb-3 flex flex-row justify-start" controlId="formBasicEvent">
                    <Form.Label>{t('adminPage.featured')}</Form.Label>
                    <Form.Check className="ml-2" type="checkbox" name="featured" defaultChecked={false} />
                </Form.Group>
                <Button variant="primary" type="submit">
                    {t('adminPage.action.submit')}
                </Button>
            </Form>
        </div>
    )
}