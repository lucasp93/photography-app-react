import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Paper, Typography } from '@mui/material';
import Alert from '@mui/material/Alert';
import type { Photo } from '../interfaces/interfaces';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';
import { useTranslation } from 'react-i18next';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

export interface PhotoCarouselProps {
    photos: Photo[];
    autoPlay?: boolean;
    arrowNav?: boolean;
    pagination?: boolean;
    interval?: number;
    loopEnabled?: boolean;
    className?: string;
}

export const PhotoCarousel: React.FC<PhotoCarouselProps> = ({
    photos = [],
    autoPlay = false,
    arrowNav = true,
    interval = 4000,
    loopEnabled = true,
}) => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const getAlbumId = (photo: Photo) =>
        photo.album_id ?? (typeof photo.album === 'object' ? photo.album?.id : photo.album);

    const handlePhotoClick = (photo: Photo) => {
        const albumId = getAlbumId(photo);
        if (albumId) {
            navigate(`/albums/${albumId}`);
        }
    };

    if (!photos || photos.length === 0) {
        return (
            <Alert severity="info" className='w-fit mx-auto!'>
                <p>{t('items.noAlbumFound')}</p>
            </Alert>
            // <Paper className="p-8 text-center text-gray-500 rounded-2xl">
            //     <Typography variant="body1">{t('items.noPhotosAvailable')}</Typography>
            // </Paper>
        );
    }

    return (
        <Swiper
            modules={[Navigation, Pagination, Autoplay]}
            slidesPerView={1}
            spaceBetween={16}
            centeredSlides={false}
            grabCursor={true}
            navigation={arrowNav}
            keyboard={true}
            breakpoints={{
                640: { slidesPerView: 2, spaceBetween: 20 },
                1024: { slidesPerView: 3, spaceBetween: 24 },
                1280: { slidesPerView: 4, spaceBetween: 24 },
            }}
            autoplay={{
                enabled: autoPlay,
                delay: interval,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
            }}
            loop={loopEnabled && photos.length > 4}
            rewind={loopEnabled && photos.length <= 4}
            className="w-full max-w-full py-3"
        >
            {photos.map((photo) => {
                const albumId = getAlbumId(photo);
                return (
                    <SwiperSlide key={photo.id} className="h-auto">
                        <div
                            role={albumId ? 'button' : undefined}
                            tabIndex={albumId ? 0 : undefined}
                            onClick={() => handlePhotoClick(photo)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handlePhotoClick(photo);
                                }
                            }}
                            className={`group relative mx-auto w-full h-80 sm:h-88 lg:h-96 overflow-hidden rounded-xl bg-gray-300 shadow-md transition-all duration-300 ease-out ${albumId
                                ? 'cursor-pointer hover:-translate-y-1 hover:shadow-xl hover:shadow-neutral-900/35 active:translate-y-0 active:scale-[0.98] active:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-600'
                                : ''
                                }`}
                        >
                            <img
                                src={photo.url}
                                alt={photo.name}
                                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                            />
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 text-center text-white opacity-100 transition-all duration-300 ease-out md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-visible:translate-y-0 md:group-focus-visible:opacity-100">
                                <span className="truncate text-base font-semibold drop-shadow-sm">
                                    {photo.name}
                                </span>
                                <p className="m-0 truncate text-xs text-neutral-200 drop-shadow-sm">
                                    {photo.author}
                                </p>
                            </div>
                        </div>
                    </SwiperSlide>
                );
            })}
        </Swiper>
    );
};

export default PhotoCarousel;