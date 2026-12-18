import React, { useEffect, useCallback } from 'react';
import type { Photo } from '../interfaces/interfaces';
import IconButton from '@mui/material/IconButton';
import Modal from '@mui/material/Modal';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface PhotoLightboxModalProps {
  photos: Photo[];
  selectedIndex: number | null;
  onClose: () => void;
  onIndexChange: (index: number) => void;
  showAlbum?: boolean;
}

export const PhotoLightboxModal: React.FC<PhotoLightboxModalProps> = ({
  photos,
  selectedIndex,
  onClose,
  onIndexChange,
  showAlbum = false,
}) => {
  const maximizedPhoto =
    selectedIndex !== null ? photos[selectedIndex] ?? null : null;

  const handlePrevPhoto = useCallback(() => {
    if (selectedIndex === null || photos.length <= 1) return;
    onIndexChange((selectedIndex - 1 + photos.length) % photos.length);
  }, [selectedIndex, photos.length, onIndexChange]);

  const handleNextPhoto = useCallback(() => {
    if (selectedIndex === null || photos.length <= 1) return;
    onIndexChange((selectedIndex + 1) % photos.length);
  }, [selectedIndex, photos.length, onIndexChange]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') handlePrevPhoto();
      if (e.key === 'ArrowRight') handleNextPhoto();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, handlePrevPhoto, handleNextPhoto]);

  return (
    <Modal
      open={maximizedPhoto !== null}
      onClose={onClose}
      aria-label={maximizedPhoto?.name ?? 'Photo preview'}
    >
      <div
        className="fixed inset-0 flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm outline-none"
        onClick={onClose}
      >
        <IconButton
          aria-label="Close preview"
          onClick={onClose}
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            color: '#fff',
            bgcolor: 'rgba(255, 255, 255, 0.14)',
            '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.28)' },
          }}
        >
          <X size={22} />
        </IconButton>

        {photos.length > 1 && (
          <>
            <IconButton
              aria-label="Previous photo"
              onClick={(e) => {
                e.stopPropagation();
                handlePrevPhoto();
              }}
              sx={{
                position: 'absolute',
                left: { xs: 8, sm: 24 },
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#fff',
                bgcolor: 'rgba(255, 255, 255, 0.14)',
                '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.28)' },
              }}
            >
              <ChevronLeft size={26} />
            </IconButton>
            <IconButton
              aria-label="Next photo"
              onClick={(e) => {
                e.stopPropagation();
                handleNextPhoto();
              }}
              sx={{
                position: 'absolute',
                right: { xs: 8, sm: 24 },
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#fff',
                bgcolor: 'rgba(255, 255, 255, 0.14)',
                '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.28)' },
              }}
            >
              <ChevronRight size={26} />
            </IconButton>
          </>
        )}

        {maximizedPhoto && (
          <div
            className="flex max-h-[90vh] max-w-[92vw] flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={maximizedPhoto.url}
              alt={maximizedPhoto.name}
              onContextMenu={(e) => e.preventDefault()}
              draggable={false}
              className="max-h-[80vh] max-w-[90vw] rounded-lg object-contain shadow-2xl select-none"
            />
            <div className="text-center text-white">
              <p className="m-0 text-base font-semibold sm:text-lg">
                {maximizedPhoto.name}
              </p>
              {maximizedPhoto.author && (
                <p className="m-0 text-xs text-neutral-300 sm:text-sm">
                  {maximizedPhoto.author}
                </p>
              )}
              {showAlbum && maximizedPhoto.album_name && (
                <p className="m-0 mt-0.5 text-xs text-neutral-400">
                  {maximizedPhoto.album_name}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default PhotoLightboxModal;
