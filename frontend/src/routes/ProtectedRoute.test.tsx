import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from '../context/AuthContext';

jest.mock('../context/AuthContext', () => ({
    useAuth: jest.fn(),
}));

const mockedUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

const renderProtected = (initialEntry = '/orders') =>
    render(
        <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
                <Route path="/" element={<div>Public Home</div>} />
                <Route element={<ProtectedRoute redirectTo="/" />}>
                    <Route path="/orders" element={<div>Protected Orders</div>} />
                </Route>
            </Routes>
        </MemoryRouter>
    );

describe('ProtectedRoute', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('shows loading placeholder while auth session is initializing', () => {
        mockedUseAuth.mockReturnValue({
            isAuthenticated: false,
            loading: true,
            user: null,
        } as unknown as ReturnType<typeof useAuth>);

        renderProtected();
        expect(screen.getByText('Loading authentication...')).toBeInTheDocument();
    });

    test('redirects unauthenticated visitors to redirectTo path', () => {
        mockedUseAuth.mockReturnValue({
            isAuthenticated: false,
            loading: false,
            user: null,
        } as unknown as ReturnType<typeof useAuth>);

        renderProtected();
        expect(screen.getByText('Public Home')).toBeInTheDocument();
        expect(screen.queryByText('Protected Orders')).not.toBeInTheDocument();
    });

    test('renders protected child route when authenticated', () => {
        mockedUseAuth.mockReturnValue({
            isAuthenticated: true,
            loading: false,
            user: { id: 1, username: 'admin', role: 'admin', email: 'a@b.com' },
        } as unknown as ReturnType<typeof useAuth>);

        renderProtected();
        expect(screen.getByText('Protected Orders')).toBeInTheDocument();
    });
});
