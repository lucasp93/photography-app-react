import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from 'react-bootstrap/Button';
import Form from 'react-bootstrap/Form';
import api from '../services/api';
import { ApiUrls } from '../utils/ApiUrls';
import { useTranslation } from 'react-i18next';

export interface AlbumFormPayload {
    name: string;
    event: string;
    author: string;
}

export interface AlbumFormProps {
    action: string;
    onSubmitAlbum?: (action: string, payload: AlbumFormPayload) => Promise<unknown>;
}

const defaultSubmitAlbum = (action: string, payload: AlbumFormPayload): Promise<unknown> => {
    const url = action === 'create' ? ApiUrls.createAlbum : ApiUrls.updateAlbum;
    return action === 'create' ? api.apiPost(url, payload) : api.apiPut(url, payload);
};

export const AlbumForm: React.FC<AlbumFormProps> = ({
    action,
    onSubmitAlbum = defaultSubmitAlbum,
}) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { event: urlEvent } = useParams<{ event?: string }>();

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const payload: AlbumFormPayload = {
            name: String(formData.get('name') ?? ''),
            event: String(formData.get('event') ?? ''),
            author: String(formData.get('author') ?? ''),
        };

        try {
            await onSubmitAlbum(action, payload);
            const eventValue = payload.event;
            navigate(`/portfolio/${eventValue}`);
        } catch (error) {
            console.error('Error creating album:', error);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center flex-1 bg-neutral-100 px-4 py-6">
            <Form className="w-full max-w-3xl bg-gray-200 border-solid rounded-md p-8 shadow-md" onSubmit={handleSubmit}>
                <p className="text-neutral-600 text-2xl font-bold mb-2">
                    {urlEvent
                        ? t('adminPage.albumForm.createTitle', {
                            event: t(`events.${urlEvent}`, { defaultValue: urlEvent }),
                        })
                        : t('adminPage.albumForm.createDefaultTitle')}
                </p>
                <Form.Group className="mb-3" controlId="formBasicName">
                    <Form.Label>{t('adminPage.name')}</Form.Label>
                    <Form.Control type="text" placeholder={t('adminPage.placeholders.enterName')} name="name" required />
                </Form.Group>
                <Form.Group className="mb-3" controlId="formBasicEvent">
                    <Form.Label>{t('adminPage.event')}</Form.Label>
                    <Form.Select
                        name="event"
                        defaultValue={urlEvent ?? ''}
                        required
                    >
                        <option value="">{t('adminPage.selectEvent')}</option>
                        <option value="weddings">{t('events.weddings')}</option>
                        <option value="birthday">{t('events.birthday')}</option>
                        <option value="family">{t('events.family')}</option>
                        <option value="business">{t('events.business')}</option>
                        <option value="maternity">{t('events.maternity')}</option>
                        <option value="newborn">{t('events.newborn')}</option>
                    </Form.Select>
                </Form.Group>
                <Form.Group className="mb-3" controlId="formBasicAuthor">
                    <Form.Label>{t('adminPage.author')}</Form.Label>
                    <Form.Control type="text" name="author" placeholder={t('adminPage.placeholders.enterAuthor')} required />
                </Form.Group>
                <Button variant="primary" type="submit">
                    {t('adminPage.action.submit')}
                </Button>
            </Form>
        </div>
    );
};