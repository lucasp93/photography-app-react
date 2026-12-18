import React from 'react';
import { useState, useEffect, useCallback } from 'react';
import type { Photo } from '../interfaces/interfaces';
import { getUserFavoritePhotos } from '../services/photoService';
//import { useAuth } from '../context/AuthContext';
import { PhotoCard } from '../components/PhotoCard';
import { PhotoLightboxModal } from '../components/PhotoLightboxModal';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import Alert from '@mui/material/Alert';
import { useTranslation } from 'react-i18next';

export const FavouritesPage: React.FC = () => {
    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [error, setError] = useState<string | null>(null);
    //const [loading, setLoading] = useState<boolean>(false);
    const [favoritePhotos, setFavoritePhotos] = useState<Photo[]>([]);
    const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
    //const { user } = useAuth();
    const { t } = useTranslation()

    const fetchFavoritePhotos = useCallback(async () => {
        let favorite_photos: Photo[] | null = [];
        try {
            favorite_photos = await getUserFavoritePhotos();
        } catch (err: any) {
            setError(err.message || 'Failed to fetch favorite photos');
            setStatus('error');
        } finally {
            setStatus('idle');
        }
        if (favorite_photos && favorite_photos?.length > 0) {
            setFavoritePhotos(favorite_photos);
        }
    }, []);

    useEffect(() => {
        setStatus('loading');
        fetchFavoritePhotos();
    }, [fetchFavoritePhotos]);

    // Callback passed to PhotoCard component to remove unfavorite items instantly
    const handleFavoriteChange = (photoId: number, newStatus: boolean) => {
        if (!newStatus) {
            // If user unfavorited the photo, filter it out of the list
            setFavoritePhotos((prevPhotos) =>
                prevPhotos.filter((p) => Number(p.id) !== Number(photoId))
            );
            setSelectedPhotoIndex(null);
        }
    }

    (status === 'loading') && <Alert severity="info">{t('items.loadingItems')}</Alert>;
    (error) && <Alert severity="error">Error: {error}</Alert>;

    return (
        <div className="flex-1 flex flex-col">
            <div className="flex flex-col items-center justify-center flex-1 px-4 pt-5 pb-5">
                {favoritePhotos && favoritePhotos.length > 0 ?
                    <Row xs={1} sm={2} lg={3} xl={4} className="g-4 justify-content-center w-100">
                        {favoritePhotos.map((photo, index) => (
                            <Col key={photo.id} className="flex justify-center">
                                <PhotoCard
                                    key={photo.id}
                                    photo={photo}
                                    isFavorited={photo.is_favorited ? true : false}
                                    showAlbum={true}
                                    showLinks={true}
                                    onPhotoClick={() => setSelectedPhotoIndex(index)}
                                    onFavoriteChange={handleFavoriteChange} />
                            </Col>
                        ))}
                    </Row> :
                    <Alert severity="warning">
                        <span>{t('items.noPhotosFound')}</span>
                    </Alert>}
            </div>

            <PhotoLightboxModal
                photos={favoritePhotos}
                selectedIndex={selectedPhotoIndex}
                onClose={() => setSelectedPhotoIndex(null)}
                onIndexChange={setSelectedPhotoIndex}
                showAlbum={true}
            />
        </div>
    )
}

export default FavouritesPage;