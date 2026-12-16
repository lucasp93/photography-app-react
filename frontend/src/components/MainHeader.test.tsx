import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MainHeader } from './MainHeader';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useNavigate: () => mockNavigate,
    useLocation: () => ({ pathname: '/' }),
}));

jest.mock('./UserDropdownComponent', () => ({
    UserDropdownComponent: () => <div data-testid="user-dropdown">UserDropdown</div>,
}));

describe('MainHeader Component', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('renders navigation buttons and user dropdown', () => {
        render(<MainHeader />);

        expect(screen.getByTitle('Home')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Portfolio' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Info' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Contact' })).toBeInTheDocument();
        expect(screen.getByTestId('user-dropdown')).toBeInTheDocument();
    });

    test('navigates home when camera icon button is clicked', () => {
        render(<MainHeader />);

        fireEvent.click(screen.getByTitle('Home'));
        expect(mockNavigate).toHaveBeenCalledWith('/');
    });

    test('navigates to /contact when Contact button is clicked', () => {
        render(<MainHeader />);

        fireEvent.click(screen.getByRole('button', { name: 'Contact' }));
        expect(mockNavigate).toHaveBeenCalledWith('/contact');
    });

    test('opens Portfolio submenu on mouseEnter and navigates when item is clicked', () => {
        render(<MainHeader />);

        fireEvent.mouseEnter(screen.getByRole('button', { name: 'Portfolio' }));
        const weddingsItem = screen.getByText('Weddings');
        expect(weddingsItem).toBeInTheDocument();

        fireEvent.click(weddingsItem);
        expect(mockNavigate).toHaveBeenCalledWith('/portfolio/weddings');
    });

    test('opens Info submenu on mouseEnter and navigates when item is clicked', () => {
        render(<MainHeader />);

        fireEvent.mouseEnter(screen.getByRole('button', { name: 'Info' }));
        const experienceItem = screen.getByText('Experience');
        expect(experienceItem).toBeInTheDocument();

        fireEvent.click(experienceItem);
        expect(mockNavigate).toHaveBeenCalledWith('/info/experience');
    });

    test('closes previous dropdown when hovering another dropdown and closes on mouseLeave', async () => {
        render(<MainHeader />);

        const infoBtn = screen.getByRole('button', { name: 'Info' });
        const portfolioBtn = screen.getByRole('button', { name: 'Portfolio' });

        // Hover Info -> opens Info menu
        fireEvent.mouseEnter(infoBtn);
        expect(screen.getByText('Experience')).toBeInTheDocument();

        // Move from Info to Portfolio -> closes Info and opens Portfolio
        fireEvent.mouseLeave(infoBtn);
        fireEvent.mouseEnter(portfolioBtn);
        expect(screen.getByText('Weddings')).toBeInTheDocument();
        await waitFor(() => {
            expect(screen.queryByText('Experience')).not.toBeInTheDocument();
        });

        // Stop hovering Portfolio -> closes Portfolio automatically
        fireEvent.mouseLeave(portfolioBtn);
        await waitFor(() => {
            expect(screen.queryByText('Weddings')).not.toBeInTheDocument();
        });
    });
});
