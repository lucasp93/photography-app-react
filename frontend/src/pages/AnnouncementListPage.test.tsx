import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import { AnnouncementListPage } from './AnnouncementListPage';
import api from '../services/api';
import { ApiUrls } from '../utils/ApiUrls';
import type { Announcement, Discount } from '../interfaces/interfaces';

jest.mock('../services/api', () => ({
    __esModule: true,
    default: {
        apiGet: jest.fn(),
        apiPost: jest.fn(),
        apiPut: jest.fn(),
        apiPatch: jest.fn(),
        apiDelete: jest.fn(),
    },
}));

const mockedApiGet = api.apiGet as jest.MockedFunction<typeof api.apiGet>;
const mockedApiPost = api.apiPost as jest.MockedFunction<typeof api.apiPost>;
const mockedApiPatch = api.apiPatch as jest.MockedFunction<typeof api.apiPatch>;

const sampleAnnouncements: Announcement[] = [
    {
        id: 1,
        text_en: '**30% off** all prints',
        text_es: '**30% de descuento** en copias',
        type: 'discount',
        enabled: true,
    },
];

const sampleDiscounts: Discount[] = [
    {
        id: 5,
        code: 'SPRING25',
        percentage: 25,
        max_uses: 10,
        uses_left: 8,
        status: 'unused',
        is_expired: false,
    },
];

describe('AnnouncementListPage', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('shows available discounts when type is discount, inserts into EN/ES text, previews, creates, and toggles switch', async () => {
        mockedApiGet
            .mockResolvedValueOnce(sampleAnnouncements)
            .mockResolvedValueOnce(sampleDiscounts);

        render(
            <MemoryRouter>
                <AnnouncementListPage />
            </MemoryRouter>,
        );

        await waitFor(() => {
            expect(screen.getByText('**30% off** all prints')).toBeInTheDocument();
        });
        expect(screen.getByText('**30% de descuento** en copias')).toBeInTheDocument();

        // Discount dropdown is hidden when type is 'info'
        expect(screen.queryByLabelText('Available Discount')).not.toBeInTheDocument();

        // Choose 'discount' type -> Available Discount dropdown appears
        fireEvent.change(screen.getByLabelText('Type'), {
            target: { value: 'discount' },
        });
        const discountSelect = screen.getByLabelText('Available Discount');
        expect(discountSelect).toBeInTheDocument();

        // Select SPRING25 -> inserts into both English and Spanish text
        fireEvent.change(discountSelect, { target: { value: '5' } });
        expect(screen.getByLabelText('English Text')).toHaveValue(
            '**25% off** using code **SPRING25**',
        );
        expect(screen.getByLabelText('Spanish Text')).toHaveValue(
            '**25% de descuento** usando el código **SPRING25**',
        );

        // Preview reflects EN & ES toggle
        expect(screen.getByText('25% off').tagName).toBe('STRONG');
        fireEvent.click(screen.getByRole('button', { name: 'ES' }));
        expect(screen.getByText('25% de descuento').tagName).toBe('STRONG');

        const created: Announcement = {
            id: 2,
            text_en: '**25% off** using code **SPRING25**',
            text_es: '**25% de descuento** usando el código **SPRING25**',
            type: 'discount',
            enabled: true,
        };
        mockedApiPost.mockResolvedValueOnce(created);
        mockedApiGet.mockResolvedValueOnce([...sampleAnnouncements, created]);

        fireEvent.click(screen.getByRole('button', { name: 'Save' }));

        await waitFor(() => {
            expect(mockedApiPost).toHaveBeenCalledWith(ApiUrls.announcements, {
                id: undefined,
                text_en: '**25% off** using code **SPRING25**',
                text_es: '**25% de descuento** usando el código **SPRING25**',
                type: 'discount',
                enabled: true,
            });
        });

        // Toggle enabled switch in table
        mockedApiPatch.mockResolvedValueOnce({
            ...sampleAnnouncements[0],
            enabled: false,
        });
        const switchInput = screen.getByLabelText('Toggle **30% off** all prints');
        expect(switchInput).toBeChecked();
        fireEvent.click(switchInput);

        await waitFor(() => {
            expect(mockedApiPatch).toHaveBeenCalledWith(
                ApiUrls.updateAnnouncement.replace(':id', '1'),
                { enabled: false },
            );
        });
    });
});
