import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Carousel from 'react-bootstrap/Carousel';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import Rating from '@mui/material/Rating';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import StarIcon from '@mui/icons-material/Star';
import PhotoCameraBackIcon from '@mui/icons-material/PhotoCameraBack';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import type { UserReview, UserReviewSummary } from '../interfaces/interfaces';
import {
    getMyReview,
    getReviews,
    getReviewsSummary,
} from '../services/reviewService';
import { ReviewDialog } from '../components/ReviewDialog';

export const TestimonialsPage: React.FC = () => {
    const { t } = useTranslation();
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const [reviews, setReviews] = useState<UserReview[]>([]);
    const [summary, setSummary] = useState<UserReviewSummary>({
        count: 0,
        average_rating: 0,
    });
    const [hasReviewed, setHasReviewed] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(true);
    const [dialogOpen, setDialogOpen] = useState<boolean>(false);

    const fetchReviewsData = useCallback(async () => {
        setLoading(true);
        try {
            const [reviewsData, summaryData, mineData] = await Promise.all([
                getReviews(),
                getReviewsSummary(),
                isAuthenticated ? getMyReview().catch(() => null) : Promise.resolve(null),
            ]);
            setReviews(reviewsData ?? []);
            setSummary(summaryData ?? { count: 0, average_rating: 0 });
            setHasReviewed(Boolean(mineData));
        } catch (err) {
            console.error('Failed to load reviews:', err);
            setReviews([]);
        } finally {
            setLoading(false);
        }
    }, [isAuthenticated]);

    useEffect(() => {
        fetchReviewsData();
    }, [fetchReviewsData]);

    const handleLeaveReviewClick = () => {
        if (!isAuthenticated) {
            navigate('/login', { state: { from: '/info/testimonials' } });
            return;
        }
        setDialogOpen(true);
    };

    const handleReviewSubmitted = (created: UserReview) => {
        setReviews((prev) => [created, ...prev]);
        setHasReviewed(true);
        setSummary((prev) => {
            const nextCount = prev.count + 1;
            const totalScore = prev.average_rating * prev.count + created.rating;
            return {
                count: nextCount,
                average_rating: Math.round((totalScore / nextCount) * 10) / 10,
            };
        });
    };
    console.log(hasReviewed)
    return (
        <div className="flex flex-col items-center justify-start md:justify-center flex-1 w-full px-3 sm:px-4 py-4 sm:py-6">
            <div className="relative w-full max-w-6xl flex flex-col items-center justify-center mb-3 gap-2">
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-light tracking-wide capitalize mb-0 text-center">
                    {t('testimonials.title')}
                </h1>
                {!hasReviewed ?
                    <div className="flex flex-col items-center md:items-end gap-1 md:absolute md:right-0 md:top-1/2 md:-translate-y-1/2">
                        <Button
                            variant="contained"
                            onClick={handleLeaveReviewClick}
                        //disabled={isAuthenticated && hasReviewed}
                        >
                            {t('testimonials.leaveReview')}
                        </Button>
                        {/* {isAuthenticated && hasReviewed && (
                            <Typography variant="caption" color="text.secondary">
                                {t('testimonials.alreadyReviewed')}
                            </Typography>
                        )} */}
                    </div> : null
                }
            </div>

            <div className="w-full max-w-4xl min-w-0 px-0 sm:px-4 py-3 sm:py-6 mx-auto">
                {loading ? (
                    <div className="flex justify-center py-10">
                        <CircularProgress />
                    </div>
                ) : reviews.length === 0 ? (
                    <Alert severity="info">{t('testimonials.noReviews')}</Alert>
                ) : (
                    <Carousel fade controls={false} indicators={true} touch={true} interval={4000} pause="hover">
                        {reviews.map((review) => (
                            <Carousel.Item key={review.id}>
                                <img
                                    className="w-full h-80 sm:h-96 md:h-[420px] object-cover rounded-lg brightness-50"
                                    src={review.photo_url}
                                    alt={review.photo_name}
                                />
                                <Carousel.Caption className="px-2 sm:px-6 pb-4 sm:pb-6">
                                    <h3 className="text-base sm:text-xl md:text-2xl font-semibold mb-1 sm:mb-2">
                                        {review.album_name}
                                    </h3>
                                    <p className="text-xs sm:text-sm md:text-base mb-1 sm:mb-2">
                                        {review.comment}
                                    </p>
                                    <span className="text-xs sm:text-sm opacity-90">
                                        {review.photo_name} — {review.user_name}
                                    </span>
                                    <div className="flex justify-center mb-1 mt-1">
                                        <Rating
                                            value={review.rating}
                                            readOnly
                                            size="small"
                                        />
                                    </div>
                                </Carousel.Caption>
                            </Carousel.Item>
                        ))}
                    </Carousel>
                )}
            </div>

            <Grid container spacing={{ xs: 1.5, md: 2 }} className="w-full max-w-6xl mx-auto mt-2 mb-2 px-3 py-3 bg-neutral-500 text-neutral-200 border-solid rounded-md">
                <Grid size={{ xs: 12, md: 6 }} className="flex items-center justify-center">
                    <Stack direction="row" spacing={1} className="items-center justify-center flex-wrap text-center mx-auto">
                        <Typography variant="subtitle1" component="div">
                            {summary.average_rating.toFixed(1)}/5
                        </Typography>
                        <StarIcon className="text-amber-400" />
                        <Typography variant="subtitle2" component="div">
                            {t('testimonials.ratingLabelCount', {
                                count: summary.count,
                            })}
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

            <ReviewDialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                onReviewSubmitted={handleReviewSubmitted}
            />
        </div>
    );
};
