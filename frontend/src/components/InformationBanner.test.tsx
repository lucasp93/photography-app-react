import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import { InformationBanner } from './InformationBanner';
import api from '../services/api';
import type { Announcement } from '../interfaces/interfaces';

jest.mock('../services/api', () => ({
    __esModule: true,
    default: {
        apiGet: jest.fn(),
    },
}));

const mockedApiGet = api.apiGet as jest.MockedFunction<typeof api.apiGet>;

const sampleAnnouncements: Announcement[] = [
    {
        id: 1,
        text_en: '**30% off** this month when you pay with Visa.',
        text_es: '**30% de descuento** este mes pagando con Visa.',
        type: 'discount',
        enabled: true,
    },
    {
        id: 2,
        text_en: '**Free delivery** when you spend more than $30,000.',
        text_es: '**Envío gratis** en compras superiores a $30,000.',
        type: 'delivery',
        enabled: true,
    },
    {
        id: 3,
        text_en: 'Want to be featured on this page? [Contact us](/contact)',
        text_es: '¿Quieres aparecer aquí? [Contáctanos](/contact)',
        type: 'promotion',
        enabled: true,
    },
];

describe('InformationBanner Component', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        sessionStorage.clear();
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    test('fetches enabled announcements, rotates through all 3 items, and supports links', async () => {
        mockedApiGet.mockResolvedValueOnce(sampleAnnouncements);

        render(
            <MemoryRouter>
                <InformationBanner />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByText('30% off')).toBeInTheDocument();
        });
        expect(screen.getByText('30% off').tagName).toBe('STRONG');

        // Auto-advance to item 2
        act(() => {
            jest.advanceTimersByTime(5000);
        });
        expect(screen.getByText('Free delivery').tagName).toBe('STRONG');

        // Auto-advance to item 3
        act(() => {
            jest.advanceTimersByTime(5000);
        });
        const contactLink = screen.getByRole('link', { name: 'Contact us' });
        expect(contactLink).toHaveAttribute('href', '/contact');
    });

    test('dismisses banner on close click and stays dismissed via sessionStorage', async () => {
        mockedApiGet.mockResolvedValueOnce(sampleAnnouncements);

        const { unmount } = render(
            <MemoryRouter>
                <InformationBanner />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByText('30% off')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('button', { name: 'Dismiss announcement' }));
        expect(screen.queryByText('30% off')).not.toBeInTheDocument();
        expect(sessionStorage.getItem('info_banner_dismissed')).toBe('true');

        unmount();
        render(
            <MemoryRouter>
                <InformationBanner />
            </MemoryRouter>,
        );
        expect(screen.queryByText('30% off')).not.toBeInTheDocument();
    });
});
