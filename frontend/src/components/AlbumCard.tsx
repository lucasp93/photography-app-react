import React, { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Album, Photo } from '../interfaces/interfaces';
import Card from 'react-bootstrap/Card';
import IconButton from '@mui/material/IconButton';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import { ApiUrls } from '../utils/ApiUrls';
import api from '../services/api';
import Alert from '@mui/material/Alert';
import { useTranslation } from 'react-i18next';

export interface AlbumCardProps {
    album: Album | null;
    showLinks?: boolean;
    fetchFeaturedPhotos?: (albumId?: string | number) => Promise<Photo[]>;
}

const FALLBACK_COVER_URL = 'https://picsum.photos/id/237/1200/800.jpg';

const defaultFetchAlbumPhotos = (albumId?: string | number): Promise<Photo[]> => {
    const url = albumId ? `${ApiUrls.getPhotos}?album_id=${albumId}` : ApiUrls.getPhotos;
    return api.apiGet<Photo[]>(url);
};

export const AlbumCard: React.FC<AlbumCardProps> = ({
    album = null,
    showLinks = true,
    fetchFeaturedPhotos: fetchPhotosFn = defaultFetchAlbumPhotos,
}) => {
    const { t } = useTranslation();
    const hasPrefetchedCover = Boolean(album && album.cover_photo_url !== undefined);
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [loading, setLoading] = useState<boolean>(!hasPrefetchedCover);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();

    const fetchAlbumPhotos = useCallback(async () => {
        if (hasPrefetchedCover) {
            setLoading(false);
            return;
        }
        try {
            const data = await fetchPhotosFn(album?.id);
            setPhotos(data);
        } catch (err) {
            console.error(`Failed to fetch photos for album ${album?.id}`, err);
            setPhotos([]);
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError(t('items.unknownError'));
            }
        } finally {
            setLoading(false);
        }
    }, [album?.id, fetchPhotosFn, hasPrefetchedCover, t]);

    const handleAlbumClick = () => {
        navigate(`/albums/${album?.id}/`);
    };

    useEffect(() => {
        fetchAlbumPhotos();
    }, [fetchAlbumPhotos]);

    if (loading) return <p>{t('items.loadingItems')}</p>
    if (error) return <Alert severity="error">Error: {error}</Alert>

    const fallbackPhoto = photos.find((p) => p.featured) ?? photos[0];
    const coverSrc =
        (hasPrefetchedCover ? album?.cover_photo_url : fallbackPhoto?.url) ||
        FALLBACK_COVER_URL;

    return (
        <Card border="secondary" bg="light" className="w-full max-w-72 hover:shadow-lg transition-shadow cursor-pointer" onClick={handleAlbumClick}>
            <Card.Img variant="top" src={coverSrc} />
            <Card.Body>
                <Card.Title>{album?.name}</Card.Title>
                <Card.Text>
                    {album?.author}
                </Card.Text>
            </Card.Body>
            {showLinks ?
                <Card.Body>
                    <IconButton size="medium" color="inherit" aria-label="Favourite"><FavoriteBorderIcon /></IconButton>
                    <IconButton size="medium" color="inherit" aria-label="Cart"><ShoppingBagIcon /></IconButton>
                </Card.Body>
                : null}
        </Card>
    )
}


export default AlbumCard;