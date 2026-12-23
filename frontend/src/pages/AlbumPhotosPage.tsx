import React from 'react';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Photo, Album } from '../interfaces/interfaces';
import { ApiUrls } from '../utils/ApiUrls';
import { PhotoCard } from '../components/PhotoCard';
import { PhotoLightboxModal } from '../components/PhotoLightboxModal';
import api from '../services/api';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { useAuth } from '../context/AuthContext';
import { getUserFavoritePhotos } from '../services/photoService';
import { useTranslation } from 'react-i18next';

export const AlbumPhotosPage: React.FC = () => {
    const { album_id } = useParams<{ album_id: string }>();
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [album, setAlbum] = useState<Album | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [favoritePhotos, setFavoritePhotos] = useState<number[]>([]); // Store favorite photo IDs
    const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
    const { t } = useTranslation();

    const { isAuthenticated, user } = useAuth();

    const navigate = useNavigate();
    const fetchAlbum = useCallback(async () => {
        const url = album_id ? ApiUrls.getAlbum.replace(':id', album_id) : ApiUrls.getAlbum;
        try {
            const data = await api.apiGet<Album>(url);
            setAlbum(data);
        } catch (err) {
            console.error(`Failed to fetch album ${album_id}`, err);
            setAlbum(null);
        }
    }, [album_id]);

    const fetchPhotos = useCallback(async () => {
        const url = album_id ? `${ApiUrls.getPhotos}?album_id=${album_id}` : ApiUrls.getPhotos;
        try {
            const data = await api.apiGet<Photo[]>(url);
            setPhotos(data);
        } catch (err) {
            console.error(`Failed to fetch photos for album ${album_id}`, err);
            setPhotos([]);
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError('An unknown error occurred');
            }
        } finally {
            setLoading(false);
        }
    }, [album_id]);

    const handleAddClick = () => {
        navigate('/photos/create/' + album_id);
    }

    const fetchFavoritePhotos = useCallback(async () => {
        const favorite_photos = await getUserFavoritePhotos();
        if (favorite_photos && favorite_photos?.length > 0) {
            const favoritePhotoIds = favorite_photos.map(photo => Number(photo.id)); // Map photo IDs
            setFavoritePhotos(favoritePhotoIds); // Set favorite photo IDs
        } else {
            setFavoritePhotos([]);
        }
    }, []);

    const handleFavoriteChange = (photoId: number, newStatus: boolean) => {
        const numericId = Number(photoId);
        setFavoritePhotos((prevFavorites) => {
            if (newStatus) {
                // Add favorite IDs if not already included
                if (prevFavorites.includes(numericId)) return prevFavorites;
                return [...prevFavorites, numericId];
            } else {
                // Remove from favorite IDs if unfavorited
                return prevFavorites.filter((id) => Number(id) !== numericId);
            }
        });
    };

    const handleFeaturedChange = (photoId: number, newStatus: boolean) => {
        const numericId = Number(photoId);
        setPhotos((prevPhotos) =>
            prevPhotos.map((p) =>
                Number(p.id) === numericId ? { ...p, featured: newStatus } : p
            )
        );
    };

    useEffect(() => {
        fetchPhotos();
        fetchAlbum();
        fetchFavoritePhotos();
    }, [fetchPhotos, fetchAlbum, fetchFavoritePhotos]);

    if (loading) return <p>{t('items.loadingPhotos')}</p>
    { error && <Alert severity="error">{error}</Alert> }
    return (
        <div className="flex-1 flex flex-col">
            <div className="flex flex-col items-center justify-center flex-1 px-4 pt-5 pb-5">
                <h1 className={`mb-4 font-serif text-3xl sm:text-4xl font-bold text-center bg-transparent ${isAuthenticated && user?.role === 'admin' ? 'mt-2' : ''}`}>
                    {album ? album.name : ''}
                </h1>
                {isAuthenticated && user?.role === 'admin' ?
                    <Button variant="contained" className="mx-auto mb-4" onClick={handleAddClick}>{t('items.addPhoto')}</Button>
                    : null
                }
                {photos.length > 0 ?
                    <Row xs={1} sm={2} lg={3} xl={4} className="g-4 justify-content-center w-100">
                        {photos.map((photo, index) => (
                            <Col key={photo.id} className="flex justify-center">
                                <PhotoCard
                                    photo={photo}
                                    isFavorited={Boolean(favoritePhotos.includes(Number(photo.id)))}
                                    showLinks={true}
                                    showFeaturedToggle={isAuthenticated && user?.role === 'admin'}
                                    onPhotoClick={() => setSelectedPhotoIndex(index)}
                                    onFavoriteChange={handleFavoriteChange}
                                    onFeaturedChange={handleFeaturedChange} />
                            </Col>
                        ))}
                    </Row> :
                    <Alert severity="info">
                        <span>{t('items.noPhotosFound')}</span>
                    </Alert>}
            </div>

            <PhotoLightboxModal
                photos={photos}
                selectedIndex={selectedPhotoIndex}
                onClose={() => setSelectedPhotoIndex(null)}
                onIndexChange={setSelectedPhotoIndex}
            />
        </div>
    )
};