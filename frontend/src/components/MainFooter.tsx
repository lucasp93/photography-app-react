import React from 'react';
import { useTranslation } from 'react-i18next';
import { Stack, IconButton } from '@mui/material';
import InstagramIcon from '@mui/icons-material/Instagram';
import TwitterIcon from '@mui/icons-material/Twitter';
import FacebookIcon from '@mui/icons-material/Facebook';
import type { AppFooterProps } from '../interfaces/interfaces';

export const MainFooter: React.FC<AppFooterProps> = ({ name }) => {
    const currentYear = new Date().getFullYear();
    const { t } = useTranslation();

    return (
        <footer className="flex flex-col sm:grid sm:grid-cols-3 items-center gap-2 py-4 px-4 sm:px-8 bg-white shadow-md">
            <Stack direction="row" spacing={2} className="justify-center sm:justify-start">
                <IconButton size="medium" color="inherit" href="https://www.instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><InstagramIcon /></IconButton>
                <IconButton size="medium" color="inherit" href="https://www.twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter"><TwitterIcon /></IconButton>
                <IconButton size="medium" color="inherit" href="https://www.facebook.com" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><FacebookIcon /></IconButton>
            </Stack>
            <div className="flex items-center justify-center">
                <span className="font-semibold text-xs! sm:text-base text-center">©{currentYear} {name} | {t('footer.allRightsReserved')}</span>
            </div>
            <div className="hidden sm:block" />
        </footer>
    )
}

export default MainFooter;