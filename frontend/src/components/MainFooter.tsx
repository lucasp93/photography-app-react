import React from 'react';
import { useTranslation } from 'react-i18next';
import { Stack, IconButton } from '@mui/material';
import InstagramIcon from '@mui/icons-material/Instagram';
import TwitterIcon from '@mui/icons-material/Twitter';
import FacebookIcon from '@mui/icons-material/Facebook';
import type { AppFooterProps, BrandItem } from '../interfaces/interfaces';
import { useAppSettings } from '../hooks/useAppSettings';
import { BrandCarousel } from './BrandCarousel';

interface SocialMediaLinks {
    instagram?: string;
    twitter?: string;
    facebook?: string;
}

const DEFAULT_SOCIAL_LINKS: SocialMediaLinks = {
    instagram: 'https://www.instagram.com',
    twitter: 'https://www.twitter.com',
    facebook: 'https://www.facebook.com',
};

export const MainFooter: React.FC<AppFooterProps> = ({ name }) => {
    const currentYear = new Date().getFullYear();
    const { t } = useTranslation();
    const { getValue: getUserSetting } = useAppSettings('users');
    const { getValue: getBrandSetting } = useAppSettings('brands');
    const configuredLinks = getUserSetting<SocialMediaLinks>(
        'social_media_links',
        DEFAULT_SOCIAL_LINKS
    );
    const links: SocialMediaLinks =
        configuredLinks && typeof configuredLinks === 'object'
            ? configuredLinks
            : DEFAULT_SOCIAL_LINKS;
    const configuredBrands = getBrandSetting<BrandItem[]>('brands', []);
    const brands = Array.isArray(configuredBrands) ? configuredBrands : [];

    return (
        <footer className="flex flex-col items-center justify-center gap-1 py-4 px-16 sm:px-8 bg-white shadow-md">
            {brands.length > 0 && (
                <div className="w-full mb-2">
                    <BrandCarousel brands={brands} />
                </div>
            )}
            <Stack direction="row" spacing={2} className="justify-center">
                {links.instagram && (
                    <IconButton size="medium" color="inherit" href={links.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><InstagramIcon /></IconButton>
                )}
                {links.twitter && (
                    <IconButton size="medium" color="inherit" href={links.twitter} target="_blank" rel="noopener noreferrer" aria-label="Twitter"><TwitterIcon /></IconButton>
                )}
                {links.facebook && (
                    <IconButton size="medium" color="inherit" href={links.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><FacebookIcon /></IconButton>
                )}
            </Stack>
            <div className="flex items-center justify-center">
                <span className="font-semibold text-xs! sm:text-base text-center">©{currentYear} {name} | {t('footer.allRightsReserved')}</span>
            </div>
        </footer>
    )
}

export default MainFooter;