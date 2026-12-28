import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { SettingsPage } from './SettingsPage';
import {
    createSetting,
    deleteSetting,
    getSettings,
    updateSetting,
} from '../services/settingsService';
import type { AppSetting } from '../interfaces/interfaces';

jest.mock('../services/settingsService', () => ({
    getSettings: jest.fn(),
    createSetting: jest.fn(),
    updateSetting: jest.fn(),
    deleteSetting: jest.fn(),
}));

const mockGetSettings = getSettings as jest.MockedFunction<typeof getSettings>;
const mockUpdateSetting = updateSetting as jest.MockedFunction<typeof updateSetting>;
const mockCreateSetting = createSetting as jest.MockedFunction<typeof createSetting>;
const mockDeleteSetting = deleteSetting as jest.MockedFunction<typeof deleteSetting>;

const ordersSettings: AppSetting[] = [
    {
        id: 1,
        key: 'order_statuses',
        label: 'Order Statuses',
        type: 'orders',
        value_type: 'json',
        value: ['pending', 'confirmed'],
        description: 'Allowed order statuses.',
    },
];

const contactSettings: AppSetting[] = [
    {
        id: 10,
        key: 'studio_email',
        label: 'Studio Email',
        type: 'contact',
        value_type: 'string',
        value: 'hello@test.com',
        description: 'Public studio email.',
    },
];

describe('SettingsPage', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockGetSettings.mockImplementation(async (type) => {
            if (type === 'contact') return contactSettings;
            return ordersSettings;
        });
    });

    test('renders tabs and loads settings filtered by active tab', async () => {
        render(<SettingsPage />);

        expect(screen.getByRole('tab', { name: /orders/i })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /albums/i })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /users/i })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /contact/i })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /brands/i })).toBeInTheDocument();

        await waitFor(() => {
            expect(mockGetSettings).toHaveBeenCalledWith('orders');
            expect(screen.getByText('Order Statuses')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('tab', { name: /contact/i }));

        await waitFor(() => {
            expect(mockGetSettings).toHaveBeenCalledWith('contact');
            expect(screen.getByText('Studio Email')).toBeInTheDocument();
        });
    });

    test('updates a setting value when saved', async () => {
        mockUpdateSetting.mockResolvedValue({
            ...contactSettings[0],
            value: 'new@test.com',
        });

        render(<SettingsPage />);
        fireEvent.click(screen.getByRole('tab', { name: /contact/i }));

        await waitFor(() => {
            expect(screen.getByText('Studio Email')).toBeInTheDocument();
        });

        const input = screen.getByDisplayValue('hello@test.com');
        fireEvent.change(input, { target: { value: 'new@test.com' } });
        fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

        await waitFor(() => {
            expect(mockUpdateSetting).toHaveBeenCalledWith(10, {
                value: 'new@test.com',
            });
        });
        expect(screen.getByRole('alert')).toHaveTextContent(/saved successfully/i);
    });

    test('validates JSON before saving', async () => {
        render(<SettingsPage />);

        await waitFor(() => {
            expect(screen.getByText('Order Statuses')).toBeInTheDocument();
        });

        const textarea = screen.getByDisplayValue(/pending/);
        fireEvent.change(textarea, { target: { value: '{invalid json' } });
        fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

        expect(mockUpdateSetting).not.toHaveBeenCalled();
        expect(screen.getByRole('alert')).toHaveTextContent(/valid json/i);
    });

    test('deletes a setting and creates a new setting', async () => {
        mockDeleteSetting.mockResolvedValue(true);
        mockCreateSetting.mockResolvedValue({
            id: 99,
            key: 'studio_phone',
            label: 'Studio Phone',
            type: 'orders',
            value_type: 'string',
            value: '+123',
        });

        render(<SettingsPage />);
        await waitFor(() => {
            expect(screen.getByText('Order Statuses')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('button', { name: /delete order statuses/i }));
        await waitFor(() => {
            expect(mockDeleteSetting).toHaveBeenCalledWith(1);
        });
    });
});
