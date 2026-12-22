import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { DiscountListPage } from './DiscountListPage';
import api from '../services/api';
import { ApiUrls } from '../utils/ApiUrls';
import type { Discount, UserProfile } from '../interfaces/interfaces';

jest.mock('../services/api', () => ({
    __esModule: true,
    default: {
        apiGet: jest.fn(),
        apiPost: jest.fn(),
        apiPut: jest.fn(),
        apiDelete: jest.fn(),
    },
}));

const mockedApiGet = api.apiGet as jest.MockedFunction<typeof api.apiGet>;
const mockedApiPost = api.apiPost as jest.MockedFunction<typeof api.apiPost>;

const sampleDiscounts: Discount[] = [
    {
        id: 1,
        code: 'SAVE30-ABC123',
        percentage: 30,
        max_uses: 10,
        uses_left: 7,
        status: 'unused',
        expires_at: '2027-01-31',
        is_expired: false,
    },
    {
        id: 2,
        code: 'WELCOME10',
        percentage: 10,
        max_uses: 1,
        uses_left: 0,
        status: 'used',
        expires_at: null,
        is_expired: false,
    },
];

const sampleUsers: UserProfile[] = [
    {
        id: 10,
        username: 'alice',
        email: 'alice@example.com',
        first_name: 'Alice',
        last_name: 'Smith',
        role: 'user',
    },
    {
        id: 11,
        username: 'bob',
        email: 'bob@example.com',
        first_name: 'Bob',
        last_name: 'Jones',
        role: 'user',
    },
];

describe('DiscountListPage', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('lists discounts with expiration, blocks duplicate codes, and generates + creates a new discount', async () => {
        mockedApiGet.mockResolvedValueOnce(sampleDiscounts);

        render(<DiscountListPage />);

        await waitFor(() => {
            expect(screen.getByText('SAVE30-ABC123')).toBeInTheDocument();
        });

        expect(screen.getByText('30%')).toBeInTheDocument();
        expect(screen.getByText('7')).toBeInTheDocument();
        expect(screen.getByText('2027-01-31')).toBeInTheDocument();
        expect(screen.getByText('WELCOME10')).toBeInTheDocument();

        // Duplicate code is rejected before hitting API
        const codeInput = screen.getByPlaceholderText('e.g. SAVE30') as HTMLInputElement;
        fireEvent.change(codeInput, { target: { value: 'welcome10' } });
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(
            screen.getByText('A discount with this code already exists.'),
        ).toBeInTheDocument();
        expect(mockedApiPost).not.toHaveBeenCalled();

        // Click Generate code button and verify a unique SAVE15-XXXXXX code is populated
        fireEvent.click(screen.getByRole('button', { name: 'Generate code' }));
        expect(codeInput.value).toMatch(/^SAVE15-[A-Z0-9]{6}$/);

        const generatedCode = codeInput.value;
        fireEvent.change(screen.getByLabelText('Expires At'), {
            target: { value: '2027-03-15' },
        });

        mockedApiPost.mockResolvedValueOnce({
            id: 3,
            code: generatedCode,
            percentage: 15,
            max_uses: 1,
            uses_left: 1,
            status: 'unused',
            expires_at: '2027-03-15',
            is_expired: false,
        });
        mockedApiGet.mockResolvedValueOnce([
            ...sampleDiscounts,
            {
                id: 3,
                code: generatedCode,
                percentage: 15,
                max_uses: 1,
                uses_left: 1,
                status: 'unused',
                expires_at: '2027-03-15',
                is_expired: false,
            },
        ]);

        fireEvent.click(screen.getByRole('button', { name: 'Save' }));

        await waitFor(() => {
            expect(mockedApiPost).toHaveBeenCalledWith(ApiUrls.discounts, {
                id: undefined,
                code: generatedCode,
                percentage: 15,
                max_uses: 1,
                uses_left: 1,
                expires_at: '2027-03-15',
            });
        });
    });

    test('opens Send Codes dialog, searches & selects all users, includes created code, and dispatches email', async () => {
        mockedApiGet
            .mockResolvedValueOnce(sampleDiscounts)
            .mockResolvedValueOnce(sampleUsers);
        mockedApiPost.mockResolvedValueOnce({
            detail: 'Discount emails queued for delivery.',
            recipients_count: 2,
            scheduled_for: null,
        });

        render(<DiscountListPage />);

        await waitFor(() => {
            expect(screen.getByText('SAVE30-ABC123')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('button', { name: /Send Codes/i }));

        await waitFor(() => {
            expect(mockedApiGet).toHaveBeenCalledWith(ApiUrls.getUsers);
        });

        // Open users dropdown, search, and toggle Select all users
        fireEvent.click(screen.getByRole('button', { name: 'Recipients' }));
        const searchBox = screen.getByPlaceholderText(
            'Search users by username or email...',
        );
        fireEvent.change(searchBox, { target: { value: 'alice' } });
        expect(screen.getByText('alice')).toBeInTheDocument();
        expect(screen.queryByText('bob')).not.toBeInTheDocument();

        fireEvent.change(searchBox, { target: { value: '' } });
        fireEvent.click(screen.getByText('Select all users'));
        expect(screen.getByText('All users selected (2)')).toBeInTheDocument();

        // Click the created active discount code chip to include it in the message
        fireEvent.click(
            screen.getByRole('button', { name: 'SAVE30-ABC123 (30%)' }),
        );
        const messageField = screen.getByLabelText('Message') as HTMLTextAreaElement;
        expect(messageField.value).toContain('SAVE30-ABC123');

        fireEvent.click(screen.getByRole('button', { name: /Send Now/i }));

        await waitFor(() => {
            expect(mockedApiPost).toHaveBeenCalledWith(
                ApiUrls.sendDiscountEmail,
                expect.objectContaining({
                    user_ids: [10, 11],
                    discount_ids: [1],
                    message: expect.stringContaining('SAVE30-ABC123'),
                    send_at: null,
                }),
            );
        });
    });
});
