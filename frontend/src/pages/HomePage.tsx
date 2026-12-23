import { useParams } from 'react-router-dom';
import { useState, useCallback, useEffect } from 'react';
import { ApiUrls } from '../utils/ApiUrls';
import api from '../services/api';
import type { Photo } from '../interfaces/interfaces';
import { PhotoCarousel } from '../components/PhotoCarousel';
import { FEATURED_CAROUSEL_LIMIT } from '../constants/app.constant';
import { useAppSettings } from '../hooks/useAppSettings';

export const HomePage = () => {
    const { album_id } = useParams<{ album_id: string }>();
    const [photos, setPhotos] = useState<Photo[]>([]);
    const { getValue: getAlbumSetting } = useAppSettings('albums');
    const rawLimit = Number(
        getAlbumSetting<number>('featured_carousel_limit', FEATURED_CAROUSEL_LIMIT)
    );
    const carouselLimit =
        Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : FEATURED_CAROUSEL_LIMIT;

    {/* Fetch photos from backend */ }
    const fetchPhotos = useCallback(async () => {
        const url = ApiUrls.getFeaturedPhotos;
        try {
            const data = await api.apiGet<Photo[]>(url);
            setPhotos(data.slice(0, carouselLimit));
        } catch (err) {
            console.error('Failed to fetch photos', err);
            setPhotos([]);
        }
    }, [album_id, carouselLimit]);
    useEffect(() => {
        fetchPhotos();
    }, [fetchPhotos]);

    return (
        <div className="flex flex-1 flex-col items-center justify-center w-full px-3 sm:px-6 py-4 sm:py-6">
            <div className="w-full max-w-7xl min-w-0 px-2 sm:px-4 py-4 sm:py-8 mx-auto">
                <PhotoCarousel
                    photos={photos}
                    autoPlay={true}
                    arrowNav={false}
                    interval={6000}
                />
            </div>
        </div>
    )
};
export default HomePage;