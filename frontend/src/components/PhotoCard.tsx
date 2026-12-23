import React, { useState, useEffect } from 'react';
import type { Photo } from '../interfaces/interfaces';
import IconButton from '@mui/material/IconButton';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import FavoriteIcon from '@mui/icons-material/Favorite';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import StarIcon from '@mui/icons-material/Star';
import { PrintSizeModal } from './PrintSizeModal';
import api from '../services/api';
import { updatePhotoFeatured } from '../services/photoService';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export interface PhotoCardProps {
  photo: Photo | null;
  isFavorited?: boolean;
  showAlbum?: boolean;
  showLinks?: boolean;
  showFeaturedToggle?: boolean;
  onPhotoClick?: (photo: Photo) => void;
  onFavoriteChange?: (photoId: number, newStatus: boolean) => void;
  onFeaturedChange?: (photoId: number, newStatus: boolean) => void;
  toggleFavorite?: (photoId: string | number) => Promise<{ is_favorited: boolean }>;
}

const defaultToggleFavorite = (photoId: string | number): Promise<{ is_favorited: boolean }> =>
  api.apiPost(`/api/photos/${photoId}/favorite`, {});

export const PhotoCard: React.FC<PhotoCardProps> = ({
  photo = null,
  isFavorited = false,
  showAlbum = false,
  showLinks = true,
  showFeaturedToggle = false,
  onPhotoClick,
  onFavoriteChange,
  onFeaturedChange,
  toggleFavorite = defaultToggleFavorite,
}) => {
  const [favorited, setFavorited] = useState<boolean>(isFavorited);
  const [featured, setFeatured] = useState<boolean>(Boolean(photo?.featured));
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isFeaturedLoading, setIsFeaturedLoading] = useState<boolean>(false);
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const canToggleFeatured = Boolean(
    showFeaturedToggle && isAuthenticated && user?.role === 'admin' && photo
  );

  const handleFavoriteToggle = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    if (isLoading || !photo) return;
    setIsLoading(true);
    // Optimistic UI update for instant feedback
    const previousSatate = favorited;
    const newOptimisticState = !previousSatate;
    setFavorited(!newOptimisticState);
    try {
      const data = await toggleFavorite(photo.id);
      const actualServerStatus = data.is_favorited;
      setFavorited(actualServerStatus);

      // Notify parent component of change
      if (onFavoriteChange) {
        onFavoriteChange(Number(photo.id), actualServerStatus);
      }
    } catch (err) {
      console.error('Failed to toggle favorite: ', err);
      // Revert to previous state on error
      setFavorited(previousSatate);
      if (onFavoriteChange) {
        onFavoriteChange(Number(photo.id), previousSatate);
      }
    } finally {
      setIsLoading(false);
    }
  }

  const handleFeaturedToggle = async () => {
    if (!canToggleFeatured || isFeaturedLoading || !photo) return;
    setIsFeaturedLoading(true);
    const previousState = featured;
    const nextState = !previousState;
    setFeatured(nextState);
    try {
      const updated = await updatePhotoFeatured(photo.id, nextState);
      const actualStatus =
        updated && typeof updated.featured === 'boolean'
          ? updated.featured
          : nextState;
      setFeatured(actualStatus);
      if (onFeaturedChange) {
        onFeaturedChange(Number(photo.id), actualStatus);
      }
    } catch (err) {
      console.error('Failed to toggle featured: ', err);
      setFeatured(previousState);
      if (onFeaturedChange) {
        onFeaturedChange(Number(photo.id), previousState);
      }
    } finally {
      setIsFeaturedLoading(false);
    }
  };

  useEffect(() => {
    setFavorited(isFavorited);
  }, [isFavorited]);

  useEffect(() => {
    setFeatured(Boolean(photo?.featured));
  }, [photo?.featured]);

  const iconButtonSx = {
    bgcolor: 'rgba(0, 0, 0, 0.45)',
    color: '#fff',
    backdropFilter: 'blur(4px)',
    '&:hover': {
      bgcolor: 'rgba(0, 0, 0, 0.7)',
    },
  };

  const isClickable = Boolean(onPhotoClick && photo);

  const handleCardClick = () => {
    if (photo && onPhotoClick) {
      onPhotoClick(photo);
    }
  };

  return (
    <div
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={isClickable ? handleCardClick : undefined}
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCardClick();
              }
            }
          : undefined
      }
      className={`group relative w-full max-w-72 h-80 sm:h-88 overflow-hidden rounded-xl bg-gray-300 shadow-md transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:shadow-neutral-900/35 ${
        isClickable
          ? 'cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-600'
          : ''
      }`}
    >
      <img
        src={photo?.url}
        alt={photo?.name ?? 'Photo'}
        onContextMenu={(e) => e.preventDefault()}
        draggable={false}
        className="w-full h-full object-cover select-none transition-transform duration-500 ease-out group-hover:scale-110"
      />

      {showLinks ? (
        <div
          className="absolute top-2.5 right-2.5 z-10 flex flex-row items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {canToggleFeatured ? (
            <IconButton
              size="small"
              aria-label="Featured"
              title={featured ? 'Featured' : 'Not featured'}
              aria-pressed={featured}
              disabled={isFeaturedLoading}
              onClick={handleFeaturedToggle}
              sx={iconButtonSx}
            >
              {featured ? (
                <StarIcon fontSize="small" className="text-amber-400" />
              ) : (
                <StarBorderIcon fontSize="small" />
              )}
            </IconButton>
          ) : null}
          <IconButton
            size="small"
            aria-label="Favourite"
            onClick={handleFavoriteToggle}
            sx={iconButtonSx}
          >
            {favorited ? (
              <FavoriteIcon fontSize="small" className="text-rose-400" />
            ) : (
              <FavoriteBorderIcon fontSize="small" />
            )}
          </IconButton>
          {photo ? (
            <PrintSizeModal
              key={photo.id}
              photo={photo}
              showAddToCartButton={true}
              trigger={
                <IconButton size="small" aria-label="Cart" sx={iconButtonSx}>
                  <ShoppingBagIcon fontSize="small" />
                </IconButton>
              }
            />
          ) : null}
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 text-center text-white opacity-100 transition-all duration-300 ease-out md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100">
        <span className="truncate text-base font-semibold drop-shadow-sm">
          {photo?.name}
        </span>
        <p className="m-0 truncate text-xs text-neutral-200 drop-shadow-sm">
          {photo?.author}
        </p>
        {showAlbum && photo?.album_name ? (
          <p className="m-0 mt-0.5 truncate text-xs text-neutral-300 drop-shadow-sm">
            {photo.album_name}
          </p>
        ) : null}
      </div>
    </div>
  )
}


export default PhotoCard;