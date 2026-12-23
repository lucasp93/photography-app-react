import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { FeaturedPhotosPage } from './FeaturedPhotosPage';
import { FEATURED_CAROUSEL_LIMIT } from '../constants/app.constant';
import { getAlbums } from '../services/albumService';
import { getPhotos, updatePhotoFeatured } from '../services/photoService';
import { getSettings } from '../services/settingsService';

jest.mock('swiper/react', () => ({
    Swiper: ({ children }: { children: React.ReactNode }) => (
        <div data-testid="album-swiper">{children}</div>
    ),
    SwiperSlide: ({ children }: { children: React.ReactNode }) => (
        <div data-testid="album-swiper-slide">{children}</div>
    ),
}));

jest.mock('swiper/modules', () => ({
    Navigation: {},
}));

jest.mock('swiper/css', () => ({}));
jest.mock('swiper/css/navigation', () => ({}));

jest.mock('../services/albumService', () => ({
    getAlbums: jest.fn(),
}));

jest.mock('../services/photoService', () => ({
    getPhotos: jest.fn(),
    updatePhotoFeatured: jest.fn(),
}));

jest.mock('../services/settingsService', () => ({
    getSettings: jest.fn(),
}));

const mockGetAlbums = getAlbums as jest.MockedFunction<typeof getAlbums>;
const mockGetPhotos = getPhotos as jest.MockedFunction<typeof getPhotos>;
const mockGetSettings = getSettings as jest.MockedFunction<typeof getSettings>;
const mockUpdatePhotoFeatured = updatePhotoFeatured as jest.MockedFunction<
    typeof updatePhotoFeatured
>;

const sampleAlbums = [
    { id: 1, name: 'Ana & Luis', event: 'weddings', author: 'Studio' },
    { id: 2, name: 'Leo 5th', event: 'birthday', author: 'Studio' },
    { id: 3, name: 'Sofia & Mark', event: 'weddings', author: 'Studio' },
];

const samplePhotos = [
    {
        id: 10,
        name: 'First Dance',
        author: 'Studio',
        url: 'https://example.com/10.jpg',
        featured: true,
        album_id: 1,
        album_name: 'Ana & Luis',
    },
    {
        id: 11,
        name: 'Wedding Rings',
        author: 'Studio',
        url: 'https://example.com/11.jpg',
        featured: false,
        album_id: 1,
        album_name: 'Ana & Luis',
    },
    {
        id: 12,
        name: 'Ceremony Exit',
        author: 'Studio',
        url: 'https://example.com/12.jpg',
        featured: false,
        album_id: 3,
        album_name: 'Sofia & Mark',
    },
    {
        id: 20,
        name: 'Birthday Cake',
        author: 'Studio',
        url: 'https://example.com/20.jpg',
        featured: false,
        album_id: 2,
        album_name: 'Leo 5th',
    },
];

describe('FeaturedPhotosPage', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockGetAlbums.mockResolvedValue(sampleAlbums);
        mockGetPhotos.mockResolvedValue(samplePhotos);
        mockGetSettings.mockResolvedValue([]);
    });

    test('renders info alert with featured count and carousel limit', async () => {
        render(<FeaturedPhotosPage />);

        await waitFor(() => {
            expect(screen.getByText('First Dance')).toBeInTheDocument();
        });

        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent(`1 / ${FEATURED_CAROUSEL_LIMIT}`);
        expect(alert).toHaveTextContent(String(FEATURED_CAROUSEL_LIMIT));
    });

    test('switches tabs by album type and renders photo cards with checkboxes', async () => {
        render(<FeaturedPhotosPage />);

        await waitFor(() => {
            expect(screen.getByText('First Dance')).toBeInTheDocument();
        });
        expect(screen.getByText('Wedding Rings')).toBeInTheDocument();
        expect(screen.getByText('Ceremony Exit')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: /ana & luis \(1\)/i })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: /sofia & mark \(0\)/i })).toBeInTheDocument();
        expect(screen.queryByText('Birthday Cake')).not.toBeInTheDocument();

        const birthdayTab = screen.getByRole('tab', { name: /birthday/i });
        fireEvent.click(birthdayTab);

        expect(screen.getByText('Birthday Cake')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: /leo 5th \(0\)/i })).toBeInTheDocument();
        expect(screen.queryByText('First Dance')).not.toBeInTheDocument();
    });

    test('toggles featured status and updates count in alert', async () => {
        mockUpdatePhotoFeatured.mockResolvedValue({
            ...samplePhotos[1],
            featured: true,
        });

        render(<FeaturedPhotosPage />);

        await waitFor(() => {
            expect(screen.getByText('Wedding Rings')).toBeInTheDocument();
        });

        const ringsCheckbox = screen.getByRole('checkbox', {
            name: /featured wedding rings/i,
        });
        expect(ringsCheckbox).not.toBeChecked();

        fireEvent.click(ringsCheckbox);

        await waitFor(() => {
            expect(mockUpdatePhotoFeatured).toHaveBeenCalledWith(11, true);
        });
        expect(ringsCheckbox).toBeChecked();
        expect(screen.getByRole('alert')).toHaveTextContent(
            `2 / ${FEATURED_CAROUSEL_LIMIT}`
        );
    });

    test('disables checking additional photos when carousel limit is reached', async () => {
        const fullPhotos = [
            ...Array.from({ length: FEATURED_CAROUSEL_LIMIT }, (_, idx) => ({
                id: idx + 1,
                name: `Featured ${idx + 1}`,
                author: 'Studio',
                url: `https://example.com/${idx + 1}.jpg`,
                featured: true,
                album_id: 1,
                album_name: 'Ana & Luis',
            })),
            {
                id: 999,
                name: 'Extra Photo',
                author: 'Studio',
                url: 'https://example.com/999.jpg',
                featured: false,
                album_id: 1,
                album_name: 'Ana & Luis',
            },
        ];
        mockGetPhotos.mockResolvedValue(fullPhotos);

        render(<FeaturedPhotosPage />);

        await waitFor(() => {
            expect(screen.getByText('Extra Photo')).toBeInTheDocument();
        });

        const extraCheckbox = screen.getByRole('checkbox', {
            name: /featured extra photo/i,
        });
        expect(extraCheckbox).toBeDisabled();

        const firstFeaturedCheckbox = screen.getByRole('checkbox', {
            name: /^featured featured 1$/i,
        });
        expect(firstFeaturedCheckbox).not.toBeDisabled();
    });

    test('renders swiper when an album has more than 5 photos', async () => {
        const sixPhotos = Array.from({ length: 6 }, (_, idx) => ({
            id: idx + 1,
            name: `Wedding Shot ${idx + 1}`,
            author: 'Studio',
            url: `https://example.com/${idx + 1}.jpg`,
            featured: idx === 0,
            album_id: 1,
            album_name: 'Ana & Luis',
        }));
        mockGetPhotos.mockResolvedValue(sixPhotos);

        render(<FeaturedPhotosPage />);

        await waitFor(() => {
            expect(screen.getByTestId('album-swiper')).toBeInTheDocument();
        });
        expect(screen.getAllByTestId('album-swiper-slide')).toHaveLength(6);
    });

    test('uses featured_carousel_limit from settings table in info alert and enforcement', async () => {
        mockGetSettings.mockResolvedValue([
            {
                id: 5,
                key: 'featured_carousel_limit',
                label: 'Featured Carousel Limit',
                type: 'albums',
                value_type: 'number',
                value: 1,
            },
        ]);

        render(<FeaturedPhotosPage />);

        await waitFor(() => {
            expect(screen.getByText('Wedding Rings')).toBeInTheDocument();
        });

        expect(mockGetSettings).toHaveBeenCalledWith('albums');
        expect(screen.getByRole('alert')).toHaveTextContent('1 / 1');
        expect(
            screen.getByRole('checkbox', { name: /featured wedding rings/i })
        ).toBeDisabled();
    });
});
