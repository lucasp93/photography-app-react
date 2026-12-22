import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import api from '../services/api';
import { ApiUrls } from '../utils/ApiUrls';
import type { Announcement } from '../interfaces/interfaces';

const DISMISSED_STORAGE_KEY = 'info_banner_dismissed';
const ROTATION_INTERVAL_MS = 5000;

export function renderFormattedParagraph(text: string): React.ReactNode[] {
    // Tokenize **bold** and [label](href) segments safely
    const pattern = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
    return text.split(pattern).map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return (
                <strong key={idx} className="font-bold">
                    {part.slice(2, -2)}
                </strong>
            );
        }
        const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
        if (linkMatch) {
            const [, label, href] = linkMatch;
            return href.startsWith('/') ? (
                <Link
                    key={idx}
                    to={href}
                    className="font-semibold text-white! underline hover:text-neutral-200!"
                >
                    {label}
                </Link>
            ) : (
                <a
                    key={idx}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-white! underline hover:text-neutral-200!"
                >
                    {label}
                </a>
            );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
}

export const InformationBanner: React.FC = () => {
    const { t, i18n } = useTranslation();
    const [dismissed, setDismissed] = useState<boolean>(() => {
        try {
            return sessionStorage.getItem(DISMISSED_STORAGE_KEY) === 'true';
        } catch {
            return false;
        }
    });
    const [announcements, setAnnouncements] = useState<Announcement[]>([]);
    const [activeIndex, setActiveIndex] = useState<number>(0);
    const [isPaused, setIsPaused] = useState<boolean>(false);

    const loadAnnouncements = React.useCallback(() => {
        return api
            .apiGet<Announcement[]>(`${ApiUrls.announcements}?enabled=true`)
            .then((data) => {
                if (Array.isArray(data)) {
                    setAnnouncements(data.filter((item) => item.enabled));
                }
            })
            .catch(() => {
                setAnnouncements([]);
            });
    }, []);

    useEffect(() => {
        if (!dismissed) {
            loadAnnouncements();
        }
        const handleAnnouncementsUpdated = () => {
            try {
                sessionStorage.removeItem(DISMISSED_STORAGE_KEY);
            } catch {
                // Ignore storage errors
            }
            setDismissed(false);
            loadAnnouncements();
        };
        window.addEventListener('announcements-updated', handleAnnouncementsUpdated);
        return () => {
            window.removeEventListener(
                'announcements-updated',
                handleAnnouncementsUpdated,
            );
        };
    }, [dismissed, loadAnnouncements]);

    const isSpanish = (i18n.language || '').toLowerCase().startsWith('es');
    const paragraphs = announcements
        .map((item) => (isSpanish ? item.text_es || item.text_en : item.text_en))
        .filter((text) => Boolean(text && text.trim()));

    useEffect(() => {
        if (dismissed || isPaused || paragraphs.length <= 1) return;
        const timer = setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % paragraphs.length);
        }, ROTATION_INTERVAL_MS);
        return () => clearInterval(timer);
    }, [dismissed, isPaused, paragraphs.length]);

    if (dismissed || paragraphs.length === 0) {
        return null;
    }

    const safeIndex = activeIndex % paragraphs.length;

    const handleDismiss = () => {
        setDismissed(true);
        try {
            sessionStorage.setItem(DISMISSED_STORAGE_KEY, 'true');
        } catch {
            // Ignore storage errors in restricted environments
        }
    };

    return (
        <div className="w-full bg-gray-200 px-3 pt-2 sm:px-6 sm:pt-3">
            <div className="mx-auto max-w-7xl">
                <div
                    role="region"
                    aria-label="Promotions and announcements"
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                    className="relative flex items-center justify-between gap-2 rounded-lg! bg-[#1976d2] px-3 py-1.5 text-white shadow-md sm:px-4"
                >
                    {paragraphs.length > 1 ? (
                        <div className="hidden sm:flex items-center gap-1.5 pl-1">
                            {paragraphs.map((_, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    aria-label={`Announcement ${idx + 1}`}
                                    onClick={() => setActiveIndex(idx)}
                                    className={`h-1.5 w-1.5 rounded-full transition-all ${idx === safeIndex
                                        ? 'w-3 bg-white'
                                        : 'bg-white/45 hover:bg-white/75'
                                        }`}
                                />
                            ))}
                        </div>
                    ) : (
                        <span className="hidden sm:block w-4" />
                    )}

                    <p className="m-0 flex-1 text-center text-xs sm:text-sm leading-snug">
                        {renderFormattedParagraph(paragraphs[safeIndex])}
                    </p>

                    <IconButton
                        size="small"
                        color="inherit"
                        onClick={handleDismiss}
                        aria-label={t('informationHeader.dismiss')}
                        title={t('informationHeader.dismiss')}
                        sx={{ p: 0.5 }}
                    >
                        <CloseIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                </div>
            </div>
        </div>
    );
};

export default InformationBanner;
