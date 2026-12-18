import React from 'react';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';

// SAMPLE DATA: replace with the photographer's real photo and story before publishing.
const PHOTO_URL = 'https://picsum.photos/id/125/1200/800.jpg';

export const AboutMe: React.FC = () => {
    const { t } = useTranslation();
    const paragraphs = t('aboutMe.content').split('\n');

    return (
        <div className="mx-auto my-auto grid w-full max-w-6xl py-4 px-4 gap-6 md:grid-cols-2 md:gap-10 lg:gap-16">
            {/* On wide screens the photo fills the height of the text next to it. */}
            <div className="relative aspect-3/2 overflow-hidden rounded-lg bg-gray-300 shadow-md md:aspect-auto md:min-h-96">
                <img src={PHOTO_URL} alt="The photographer" className="absolute inset-0 size-full object-cover" />
            </div>
            <div className="flex flex-col justify-center gap-4">
                <Typography variant="h4" component="h1">{t('aboutMe.title')}</Typography>
                {paragraphs.map((text, index) => (
                    <Typography key={index} className="text-gray-700">{text}</Typography>
                ))}
            </div>
        </div>
    );
}