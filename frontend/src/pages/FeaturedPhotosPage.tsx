import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import {
    ALBUM_EVENT_TYPES,
    FEATURED_CAROUSEL_LIMIT,
} from '../constants/app.constant';
import type { Album, Photo } from '../interfaces/interfaces';
import { getAlbums } from '../services/albumService';
import { getPhotos, updatePhotoFeatured } from '../services/photoService';
import { getSettings } from '../services/settingsService';

type AlbumEventType = string;

const ALBUM_SWIPER_THRESHOLD = 5;

const getPhotoAlbumId = (photo: Photo): string => {
    const rawId =
        photo.album_id ??
        (typeof photo.album === 'object' ? photo.album?.id : photo.album);
    return rawId !== undefined && rawId !== null ? String(rawId) : '';
};

export const FeaturedPhotosPage: React.FC = () => {
    const { t } = useTranslation();
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [albums, setAlbums] = useState<Album[]>([]);
    const [activeTab, setActiveTab] = useState<AlbumEventType>(ALBUM_EVENT_TYPES[0]);
    const [loading, setLoading] = useState<boolean>(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [updatingIds, setUpdatingIds] = useState<Record<string, boolean>>({});
    const [carouselLimit, setCarouselLimit] = useState<number>(
        FEATURED_CAROUSEL_LIMIT
    );
    const [albumEventTypes, setAlbumEventTypes] = useState<string[]>([
        ...ALBUM_EVENT_TYPES,
    ]);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setErrorMessage(null);
        try {
            const [photosData, albumsData, albumSettings] = await Promise.all([
                getPhotos(),
                getAlbums(),
                getSettings('albums').catch(() => []),
            ]);
            setPhotos(photosData ?? []);
            setAlbums(albumsData ?? []);
            const settingsList = albumSettings ?? [];
            const limitSetting = settingsList.find(
                (item) => item.key === 'featured_carousel_limit'
            );
            const parsedLimit = Number(limitSetting?.value);
            if (Number.isFinite(parsedLimit) && parsedLimit > 0) {
                setCarouselLimit(parsedLimit);
            }
            const eventTypesSetting = settingsList.find(
                (item) => item.key === 'album_event_types'
            );
            if (
                Array.isArray(eventTypesSetting?.value) &&
                eventTypesSetting.value.length > 0
            ) {
                const nextTypes = eventTypesSetting.value.map(String);
                setAlbumEventTypes(nextTypes);
                setActiveTab((prev) =>
                    nextTypes.includes(prev) ? prev : nextTypes[0]
                );
            }
        } catch (err) {
            console.error('Failed to load featured photos data:', err);
            setErrorMessage(t('featuredPage.loadError'));
        } finally {
            setLoading(false);
        }
    }, [t]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const albumEventById = useMemo(() => {
        const map = new Map<string, string>();
        for (const album of albums) {
            map.set(String(album.id), album.event);
        }
        return map;
    }, [albums]);

    const albumNameById = useMemo(() => {
        const map = new Map<string, string>();
        for (const album of albums) {
            map.set(String(album.id), album.name);
        }
        return map;
    }, [albums]);

    const photosByEvent = useMemo(() => {
        const grouped: Record<string, Photo[]> = {};
        for (const eventType of albumEventTypes) {
            grouped[eventType] = [];
        }

        for (const photo of photos) {
            const albumId = getPhotoAlbumId(photo);
            const eventType = albumEventById.get(albumId);
            if (eventType && eventType in grouped) {
                grouped[eventType].push(photo);
            }
        }

        for (const eventType of albumEventTypes) {
            grouped[eventType].sort((a, b) => {
                if (a.featured !== b.featured) {
                    return a.featured ? -1 : 1;
                }
                return Number(a.id) - Number(b.id);
            });
        }

        return grouped;
    }, [photos, albumEventById, albumEventTypes]);

    const totalFeaturedCount = useMemo(
        () => photos.filter((photo) => photo.featured).length,
        [photos]
    );

    const isAtLimit = totalFeaturedCount >= carouselLimit;
    const isOverLimit = totalFeaturedCount > carouselLimit;
    const activePhotos = photosByEvent[activeTab] ?? [];

    const activePhotosByAlbum = useMemo(() => {
        const groups = new Map<string, { albumName: string; photos: Photo[] }>();

        for (const photo of activePhotos) {
            const albumId = getPhotoAlbumId(photo);
            const albumName =
                photo.album_name || albumNameById.get(albumId) || '—';
            const groupKey = albumId || albumName;

            if (!groups.has(groupKey)) {
                groups.set(groupKey, { albumName, photos: [] });
            }
            groups.get(groupKey)!.photos.push(photo);
        }

        return Array.from(groups.entries()).sort((a, b) =>
            a[1].albumName.localeCompare(b[1].albumName)
        );
    }, [activePhotos, albumNameById]);

    const handleToggleFeatured = async (photo: Photo) => {
        const photoKey = String(photo.id);
        const nextFeatured = !photo.featured;

        if (nextFeatured && totalFeaturedCount >= carouselLimit) {
            return;
        }

        setErrorMessage(null);
        setUpdatingIds((prev) => ({ ...prev, [photoKey]: true }));
        setPhotos((prev) =>
            prev.map((item) =>
                String(item.id) === photoKey
                    ? { ...item, featured: nextFeatured }
                    : item
            )
        );

        try {
            const updated = await updatePhotoFeatured(photo.id, nextFeatured);
            if (updated && typeof updated.featured === 'boolean') {
                setPhotos((prev) =>
                    prev.map((item) =>
                        String(item.id) === photoKey
                            ? { ...item, featured: updated.featured }
                            : item
                    )
                );
            }
        } catch (err) {
            console.error('Failed to update featured status:', err);
            setPhotos((prev) =>
                prev.map((item) =>
                    String(item.id) === photoKey
                        ? { ...item, featured: photo.featured }
                        : item
                )
            );
            setErrorMessage(t('featuredPage.updateError'));
        } finally {
            setUpdatingIds((prev) => {
                const next = { ...prev };
                delete next[photoKey];
                return next;
            });
        }
    };

    const renderPhotoCard = (photo: Photo) => {
        const photoKey = String(photo.id);
        const isUpdating = Boolean(updatingIds[photoKey]);
        const checkboxDisabled = isUpdating || (!photo.featured && isAtLimit);

        return (
            <Card
                key={photo.id}
                variant="outlined"
                sx={{ width: '100%', maxWidth: 256 }}
                className={`flex flex-col h-full transition-shadow hover:shadow-md ${
                    photo.featured ? 'border-blue-500' : ''
                }`}
            >
                <CardMedia
                    component="img"
                    image={photo.url}
                    alt={photo.name}
                    sx={{ height: 170, objectFit: 'cover' }}
                />
                <CardContent
                    sx={{
                        p: 1.5,
                        '&:last-child': { pb: 1 },
                    }}
                    className="flex flex-col gap-0.5 flex-1"
                >
                    <Typography
                        variant="subtitle2"
                        component="h3"
                        className="font-medium truncate"
                        title={photo.name}
                    >
                        {photo.name}
                    </Typography>
                    <FormControlLabel
                        sx={{ ml: -0.5, mr: 0, mt: 0.25 }}
                        control={
                            <Checkbox
                                size="small"
                                checked={Boolean(photo.featured)}
                                disabled={checkboxDisabled}
                                onChange={() => handleToggleFeatured(photo)}
                                slotProps={{
                                    input: {
                                        'aria-label': `${t('adminPage.featured')} ${photo.name}`,
                                    },
                                }}
                            />
                        }
                        label={
                            <Typography variant="body2">
                                {t('adminPage.featured')}
                            </Typography>
                        }
                    />
                </CardContent>
            </Card>
        );
    };

    return (
        <div className="container py-4">
            <Typography variant="h5" component="h1" className="mb-3 font-semibold">
                {t('featuredPage.title')}
            </Typography>

            <Alert severity="info" className="mb-4">
                <span>
                    {t('featuredPage.infoAlert', {
                        count: totalFeaturedCount,
                        limit: carouselLimit,
                    })}
                </span>
                {isOverLimit && (
                    <span className="ms-1">
                        {t('featuredPage.overLimit', {
                            limit: carouselLimit,
                        })}
                    </span>
                )}
                {!isOverLimit && isAtLimit && (
                    <span className="ms-1">{t('featuredPage.limitReached')}</span>
                )}
            </Alert>

            {errorMessage && (
                <Alert severity="error" className="mb-4">
                    {errorMessage}
                </Alert>
            )}

            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
                <Tabs
                    value={activeTab}
                    onChange={(_event, newValue: AlbumEventType) => setActiveTab(newValue)}
                    variant="scrollable"
                    scrollButtons="auto"
                    aria-label={t('featuredPage.title')}
                >
                    {albumEventTypes.map((eventType) => {
                        const featuredInType = (photosByEvent[eventType] ?? []).filter(
                            (p) => p.featured
                        ).length;
                        return (
                            <Tab
                                key={eventType}
                                value={eventType}
                                label={`${t(`events.${eventType}`, {
                                    defaultValue: eventType,
                                })} (${featuredInType})`}
                            />
                        );
                    })}
                </Tabs>
            </Box>

            {loading ? (
                <Box className="flex justify-center py-10">
                    <CircularProgress />
                </Box>
            ) : activePhotosByAlbum.length === 0 ? (
                <Alert severity="warning">{t('featuredPage.noPhotosInType')}</Alert>
            ) : (
                <div className="flex flex-col gap-6">
                    {activePhotosByAlbum.map(([groupKey, group]) => {
                        const featuredInAlbum = group.photos.filter(
                            (p) => p.featured
                        ).length;

                        return (
                            <section key={groupKey} className="flex flex-col gap-3">
                                <Box>
                                    <Typography
                                        variant="h6"
                                        component="h2"
                                        className="font-semibold"
                                    >
                                        {group.albumName} ({featuredInAlbum})
                                    </Typography>
                                    <Divider sx={{ mt: 0.75 }} />
                                </Box>
                                {group.photos.length > ALBUM_SWIPER_THRESHOLD ? (
                                    <Swiper
                                        modules={[Navigation]}
                                        slidesPerView={1}
                                        spaceBetween={12}
                                        navigation={true}
                                        grabCursor={true}
                                        breakpoints={{
                                            640: { slidesPerView: 2, spaceBetween: 12 },
                                            768: { slidesPerView: 3, spaceBetween: 12 },
                                            1024: { slidesPerView: 4, spaceBetween: 12 },
                                            1280: { slidesPerView: 5, spaceBetween: 16 },
                                        }}
                                        className="w-full max-w-full py-1"
                                    >
                                        {group.photos.map((photo) => (
                                            <SwiperSlide
                                                key={photo.id}
                                                className="flex justify-center h-auto"
                                            >
                                                {renderPhotoCard(photo)}
                                            </SwiperSlide>
                                        ))}
                                    </Swiper>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 justify-items-center sm:justify-items-start">
                                        {group.photos.map((photo) => renderPhotoCard(photo))}
                                    </div>
                                )}
                            </section>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default FeaturedPhotosPage;
