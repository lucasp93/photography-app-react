import React from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import type { BrandItem } from '../interfaces/interfaces';
import { Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

export interface BrandCarouselProps {
    brands: BrandItem[];
    autoPlay?: boolean;
    interval?: number;
}

export const BrandCarousel: React.FC<BrandCarouselProps> = ({
    brands,
    autoPlay = true,
    interval = 3500,
}) => {
    const validBrands = brands.filter(
        (brand) => brand && brand.image_url && brand.link_url
    );

    if (validBrands.length === 0) {
        return null;
    }
    const { t } = useTranslation();

    return (
        <div className="w-full max-w-6xl mx-auto px-2 py-2">
            <Typography variant="h6" sx={{ textAlign: 'center', pb: 2 }}>{t('footer.trustInUs')}</Typography>
            <Swiper
                modules={[Autoplay]}
                slidesPerView={2}
                spaceBetween={12}
                grabCursor={true}
                navigation={validBrands.length > 2}
                breakpoints={{
                    640: { slidesPerView: 3, spaceBetween: 16 },
                    768: { slidesPerView: 4, spaceBetween: 16 },
                    1024: { slidesPerView: 5, spaceBetween: 20 },
                    1280: { slidesPerView: 6, spaceBetween: 20 },
                }}
                autoplay={{
                    enabled: autoPlay && validBrands.length > 1,
                    delay: interval,
                    disableOnInteraction: true,
                    pauseOnMouseEnter: true,
                }}
                loop={validBrands.length > 1}
                className="w-full max-w-full"
            >
                {validBrands.map((brand) => (
                    <SwiperSlide
                        key={brand.id}
                        className="flex items-center justify-center"
                    >
                        <a
                            href={brand.link_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={brand.name}
                            title={brand.name}
                            className="flex items-center justify-center h-24 w-full px-1 py-1 rounded-lg transition-all duration-200 hover:bg-neutral-100 hover:shadow-sm"
                        >
                            <img
                                src={brand.image_url}
                                alt={brand.name}
                                className="rounded-lg max-h-20 max-w-full object-contain grayscale opacity-80 transition-all duration-200 hover:grayscale-0 hover:opacity-100"
                            />
                        </a>
                    </SwiperSlide>
                ))}
            </Swiper>
        </div>
    );
};

export default BrandCarousel;
