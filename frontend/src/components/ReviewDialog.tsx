import React, { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Rating from '@mui/material/Rating';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import type { Album, Photo, UserReview } from '../interfaces/interfaces';
import api from '../services/api';
import { getAlbums } from '../services/albumService';
import { createReview } from '../services/reviewService';
import { ApiUrls } from '../utils/ApiUrls';

const MAX_REVIEW_LENGTH = 200;

export interface ReviewDialogProps {
    open: boolean;
    onClose: () => void;
    onReviewSubmitted: (review: UserReview) => void;
}

export const ReviewDialog: React.FC<ReviewDialogProps> = ({
    open,
    onClose,
    onReviewSubmitted,
}) => {
    const { t } = useTranslation();
    const [albums, setAlbums] = useState<Album[]>([]);
    const [photos, setPhotos] = useState<Photo[]>([]);
    const [albumId, setAlbumId] = useState<string>('');
    const [photoId, setPhotoId] = useState<string>('');
    const [rating, setRating] = useState<number>(5);
    const [comment, setComment] = useState<string>('');
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        let active = true;
        setErrorMessage(null);
        getAlbums()
            .then((data) => {
                if (active) {
                    setAlbums(data ?? []);
                }
            })
            .catch(() => {
                if (active) {
                    setAlbums([]);
                }
            });
        return () => {
            active = false;
        };
    }, [open]);

    useEffect(() => {
        if (!open || !albumId) {
            setPhotos([]);
            setPhotoId('');
            return;
        }
        let active = true;
        api.apiGet<Photo[]>(`${ApiUrls.getPhotos}?album_id=${albumId}`)
            .then((data) => {
                if (active) {
                    setPhotos(data ?? []);
                    setPhotoId('');
                }
            })
            .catch(() => {
                if (active) {
                    setPhotos([]);
                    setPhotoId('');
                }
            });
        return () => {
            active = false;
        };
    }, [open, albumId]);

    const handleClose = () => {
        if (submitting) return;
        setErrorMessage(null);
        onClose();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage(null);

        const trimmedComment = comment.trim();
        if (!albumId || !photoId) {
            setErrorMessage(t('testimonials.dialog.selectAlbumPhotoError'));
            return;
        }
        if (!trimmedComment) {
            setErrorMessage(t('testimonials.dialog.commentRequiredError'));
            return;
        }
        if (trimmedComment.length > MAX_REVIEW_LENGTH) {
            setErrorMessage(t('testimonials.dialog.maxLengthError'));
            return;
        }

        setSubmitting(true);
        try {
            const created = await createReview({
                album: Number(albumId),
                photo: Number(photoId),
                rating,
                comment: trimmedComment,
            });
            setAlbumId('');
            setPhotoId('');
            setRating(5);
            setComment('');
            onReviewSubmitted(created);
            onClose();
        } catch (err) {
            console.error('Failed to submit review:', err);
            setErrorMessage(t('testimonials.dialog.submitError'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
            <form onSubmit={handleSubmit}>
                <DialogTitle>{t('testimonials.dialog.title')}</DialogTitle>
                <DialogContent className="flex flex-col gap-3 pt-2">
                    {errorMessage && <Alert severity="error">{errorMessage}</Alert>}

                    <TextField
                        select
                        label={t('testimonials.dialog.albumLabel')}
                        value={albumId}
                        onChange={(e) => setAlbumId(e.target.value)}
                        size="small"
                        margin="dense"
                        required
                        fullWidth
                    >
                        {albums.map((album) => (
                            <MenuItem key={album.id} value={String(album.id)}>
                                {album.name}
                            </MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        select
                        label={t('testimonials.dialog.photoLabel')}
                        value={photoId}
                        onChange={(e) => setPhotoId(e.target.value)}
                        size="small"
                        disabled={!albumId || photos.length === 0}
                        required
                        fullWidth
                    >
                        {photos.map((photo) => (
                            <MenuItem key={photo.id} value={String(photo.id)}>
                                {photo.name}
                            </MenuItem>
                        ))}
                    </TextField>

                    <Box className="flex items-center gap-2">
                        <Typography variant="body2">
                            {t('testimonials.dialog.ratingLabel')}
                        </Typography>
                        <Rating
                            name="review-rating"
                            value={rating}
                            onChange={(_event, newValue) => {
                                if (newValue !== null) {
                                    setRating(newValue);
                                }
                            }}
                        />
                    </Box>

                    <TextField
                        label={t('testimonials.dialog.commentLabel')}
                        value={comment}
                        onChange={(e) =>
                            setComment(e.target.value.slice(0, MAX_REVIEW_LENGTH))
                        }
                        multiline
                        rows={3}
                        required
                        fullWidth
                        helperText={`${comment.length} / ${MAX_REVIEW_LENGTH}`}
                        slotProps={{
                            htmlInput: { maxLength: MAX_REVIEW_LENGTH },
                        }}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose} disabled={submitting}>
                        {t('testimonials.dialog.cancel')}
                    </Button>
                    <Button type="submit" variant="contained" disabled={submitting}>
                        {submitting
                            ? t('testimonials.dialog.submitting')
                            : t('testimonials.dialog.submit')}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};
