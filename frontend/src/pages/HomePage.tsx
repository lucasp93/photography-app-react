import { useParams } from 'react-router-dom';
import { useState, useCallback, useEffect } from 'react';
import { ApiUrls } from '../utils/ApiUrls';
import api from '../services/api';
import type { Photo } from '../interfaces/interfaces';
import { PhotoCarousel } from '../components/PhotoCarousel';

export const HomePage = () => {
    const { album_id } = useParams<{ album_id: string }>();
    const [photos, setPhotos] = useState<Photo[]>([]);

    {/* Fetch photos from backend */ }
    const fetchPhotos = useCallback(async () => {
        const url = ApiUrls.getFeaturedPhotos;
        try {
            const data = await api.apiGet<Photo[]>(url);
            setPhotos(data);
        } catch (err) {
            console.error('Failed to fetch photos', err);
            setPhotos([]);
        }
    }, [album_id]);
    useEffect(() => {
        fetchPhotos();
    }, [fetchPhotos]);

    return (
        <div className="flex flex-1 flex-col items-center justify-center w-full px-3 sm:px-6 py-4 sm:py-6 bg-neutral-200 border rounded-lg shadow-lg">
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