import React from 'react';
import Carousel from 'react-bootstrap/Carousel';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import StarIcon from '@mui/icons-material/Star';
import PhotoCameraBackIcon from '@mui/icons-material/PhotoCameraBack';
import { useTranslation } from 'react-i18next';

interface TestimonialSlide {
    alt: string;
    title: string;
    quote: string;
    author: string;
}

const SLIDE_IMAGES = [
    'https://picsum.photos/id/211/2560/1440.jpg',
    'https://picsum.photos/id/116/2560/1440.jpg',
    'https://picsum.photos/id/111/2560/1440.jpg',
];

export const TestimonialsPage: React.FC = () => {
    const { t } = useTranslation();
    const slides = t('testimonials.slides', { returnObjects: true }) as TestimonialSlide[];

    return (
        <div className="flex flex-col items-center justify-start md:justify-center flex-1 bg-gray-200 px-3 sm:px-4 py-4 sm:py-6">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-light tracking-wide capitalize mb-2">
                {t('testimonials.title')}
            </h1>
            <div className="w-full max-w-4xl min-w-0 px-0 sm:px-4 py-3 sm:py-6 mx-auto">
                <Carousel fade>
                    {slides.map((slide, index) => (
                        <Carousel.Item key={index}>
                            <img
                                className="w-full h-80 sm:h-96 md:h-[420px] object-cover rounded-lg brightness-50"
                                src={SLIDE_IMAGES[index]}
                                alt={slide.alt}
                            />
                            <Carousel.Caption className="px-2 sm:px-6 pb-4 sm:pb-6">
                                <h3 className="text-base sm:text-xl md:text-2xl font-semibold mb-1 sm:mb-2">
                                    {slide.title}
                                </h3>
                                <p className="text-xs sm:text-sm md:text-base mb-1 sm:mb-2">
                                    {slide.quote}
                                </p>
                                <span className="text-xs sm:text-sm opacity-90">{slide.author}</span>
                            </Carousel.Caption>
                        </Carousel.Item>
                    ))}
                </Carousel>
            </div>
            <Grid container spacing={{ xs: 1.5, md: 2 }} className="w-full max-w-6xl mx-auto mt-2 mb-2 px-3 py-3 bg-neutral-500 text-neutral-200 border-solid rounded-md">
                <Grid size={{ xs: 12, md: 6 }} className="flex items-center justify-center">
                    <Stack direction="row" spacing={1} className="items-center justify-center flex-wrap text-center mx-auto">
                        <Typography variant="subtitle1" component="div">
                            4.8/5
                        </Typography>
                        <StarIcon className="text-amber-400" />
                        <Typography variant="subtitle2" component="div">
                            {t('testimonials.ratingLabel')}
                        </Typography>
                    </Stack>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }} className="flex items-center justify-center">
                    <Stack direction="row" spacing={1} className="items-center justify-center flex-wrap text-center mx-auto">
                        <PhotoCameraBackIcon className="text-neutral-100" />
                        <Typography variant="subtitle2" component="div">
                            {t('testimonials.featuredLabel')}
                        </Typography>
                    </Stack>
                </Grid>
            </Grid>
        </div>
    );
}