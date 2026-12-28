import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { TestimonialsPage } from './TestimonialsPage';
import {
    getMyReview,
    getReviews,
    getReviewsSummary,
} from '../services/reviewService';

const mockNavigate = jest.fn();
const mockUseAuth = jest.fn(() => ({ isAuthenticated: false }));

jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useNavigate: () => mockNavigate,
}));

jest.mock('../context/AuthContext', () => ({
    useAuth: () => mockUseAuth(),
}));

jest.mock('../services/reviewService', () => ({
    getReviews: jest.fn(),
    getReviewsSummary: jest.fn(),
    getMyReview: jest.fn(),
    createReview: jest.fn(),
}));

jest.mock('../services/albumService', () => ({
    getAlbums: jest.fn().mockResolvedValue([]),
}));

const mockedGetReviews = getReviews as jest.MockedFunction<typeof getReviews>;
const mockedGetSummary = getReviewsSummary as jest.MockedFunction<
    typeof getReviewsSummary
>;
const mockedGetMyReview = getMyReview as jest.MockedFunction<typeof getMyReview>;

const sampleReviews = [
    {
        id: 1,
        user: 10,
        user_name: 'Alice Smith',
        album: 1,
        album_name: 'Summer Wedding',
        photo: 100,
        photo_name: 'First Dance',
        photo_url: 'https://example.com/100.jpg',
        rating: 5,
        comment: 'Absolutely magical wedding photos!',
    },
];

describe('TestimonialsPage', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockUseAuth.mockReturnValue({ isAuthenticated: false });
        mockedGetReviews.mockResolvedValue(sampleReviews);
        mockedGetSummary.mockResolvedValue({ count: 3, average_rating: 4.7 });
        mockedGetMyReview.mockResolvedValue(null);
    });

    test('renders DB reviews and calculated star summary', async () => {
        render(<TestimonialsPage />);

        await waitFor(() => {
            expect(screen.getByText('Summer Wedding')).toBeInTheDocument();
        });
        expect(
            screen.getByText('Absolutely magical wedding photos!')
        ).toBeInTheDocument();
        expect(screen.getByText(/First Dance — Alice Smith/)).toBeInTheDocument();
        expect(screen.getByText('4.7/5')).toBeInTheDocument();
        expect(
            screen.getByText(/Rating across 3 Verified Client Review/i)
        ).toBeInTheDocument();
    });

    test('redirects guest users to login when clicking Leave a Review', async () => {
        render(<TestimonialsPage />);

        await waitFor(() => {
            expect(screen.getByText('Summer Wedding')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('button', { name: /leave a review/i }));
        expect(mockNavigate).toHaveBeenCalledWith('/login', {
            state: { from: '/info/testimonials' },
        });
    });

    test('hides Leave a Review button when authenticated user already reviewed', async () => {
        mockUseAuth.mockReturnValue({ isAuthenticated: true });
        mockedGetMyReview.mockResolvedValue(sampleReviews[0]);

        render(<TestimonialsPage />);

        await waitFor(() => {
            expect(screen.getByText('Summer Wedding')).toBeInTheDocument();
        });

        expect(
            screen.queryByRole('button', { name: /leave a review/i })
        ).not.toBeInTheDocument();
    });
});
