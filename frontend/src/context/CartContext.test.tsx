import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { CartProvider, useCart } from './CartContext';
import type { Photo } from '../interfaces/interfaces';

const mockPhotoA: Photo = {
    id: 1,
    name: 'Golden Sunset',
    author: 'Jane',
    featured: true,
    is_favorited: false,
    album: null,
    url: 'https://example.com/a.jpg',
    album_id: 10,
    album_name: 'Weddings',
    album_author: 'Jane',
    size: '15x20',
};

const mockPhotoB: Photo = {
    ...mockPhotoA,
    id: 2,
    name: 'Ocean Breeze',
};

const CartTestHarness = () => {
    const {
        items,
        itemCount,
        totalPrice,
        discountAmount,
        finalPrice,
        applyDiscount,
        removeDiscount,
        addItem,
        removeItem,
        updateQuantity,
        updateSize,
        clearCart,
    } = useCart();

    return (
        <div>
            <span data-testid="count">{itemCount}</span>
            <span data-testid="total">{totalPrice}</span>
            <span data-testid="discount">{discountAmount}</span>
            <span data-testid="final">{finalPrice}</span>
            <span data-testid="items">{JSON.stringify(items)}</span>
            <button onClick={() => addItem(mockPhotoA, '15x20', 22)}>Add A 15x20</button>
            <button onClick={() => addItem(mockPhotoA, '20x30', 26)}>Add A 20x30</button>
            <button onClick={() => addItem(mockPhotoB, '15x20', 22)}>Add B 15x20</button>
            <button onClick={() => updateQuantity(1, '15x20', 3)}>Set A Qty 3</button>
            <button onClick={() => updateQuantity(1, '15x20', 0)}>Set A Qty 0</button>
            <button onClick={() => updateSize(1, 'A4', 24)}>Resize A to A4</button>
            <button onClick={() => removeItem(2, '15x20')}>Remove B</button>
            <button onClick={() => applyDiscount({ id: 1, code: 'SAVE30', percentage: 30 })}>
                Apply 30%
            </button>
            <button onClick={() => removeDiscount()}>Remove Discount</button>
            <button onClick={() => clearCart()}>Clear</button>
        </div>
    );
};

describe('CartContext', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    test('adds items, increments duplicate photo+size, and calculates totals', () => {
        render(
            <CartProvider>
                <CartTestHarness />
            </CartProvider>
        );

        fireEvent.click(screen.getByText('Add A 15x20'));
        fireEvent.click(screen.getByText('Add A 15x20'));
        fireEvent.click(screen.getByText('Add B 15x20'));

        expect(screen.getByTestId('count')).toHaveTextContent('3');
        expect(screen.getByTestId('total')).toHaveTextContent('66');
    });

    test('updates quantity, removes item when quantity drops below 1, and updates size/price', () => {
        render(
            <CartProvider>
                <CartTestHarness />
            </CartProvider>
        );

        fireEvent.click(screen.getByText('Add A 15x20'));
        fireEvent.click(screen.getByText('Set A Qty 3'));
        expect(screen.getByTestId('count')).toHaveTextContent('3');
        expect(screen.getByTestId('total')).toHaveTextContent('66');

        fireEvent.click(screen.getByText('Resize A to A4'));
        expect(screen.getByTestId('total')).toHaveTextContent('72');

        // Re-add 15x20 and drop its quantity to 0 to confirm auto-removal
        fireEvent.click(screen.getByText('Add A 15x20'));
        fireEvent.click(screen.getByText('Set A Qty 0'));
        expect(screen.getByTestId('count')).toHaveTextContent('3');
    });

    test('persists cart to localStorage and clears cleanly', () => {
        const { unmount } = render(
            <CartProvider>
                <CartTestHarness />
            </CartProvider>
        );

        fireEvent.click(screen.getByText('Add B 15x20'));
        expect(localStorage.getItem('photography-app-cart')).toContain('Ocean Breeze');

        unmount();

        // Re-mount provider to verify hydration from localStorage
        render(
            <CartProvider>
                <CartTestHarness />
            </CartProvider>
        );
        expect(screen.getByTestId('count')).toHaveTextContent('1');
        expect(screen.getByTestId('total')).toHaveTextContent('22');

        fireEvent.click(screen.getByText('Clear'));
        expect(screen.getByTestId('count')).toHaveTextContent('0');
        expect(screen.getByTestId('total')).toHaveTextContent('0');
    });

    test('applies percentage discount, calculates finalPrice, and clears discount', () => {
        render(
            <CartProvider>
                <CartTestHarness />
            </CartProvider>
        );

        fireEvent.click(screen.getByText('Add A 15x20'));
        fireEvent.click(screen.getByText('Set A Qty 3'));
        // Subtotal = 66, 30% discount = 19.8, finalPrice = 46.2
        fireEvent.click(screen.getByText('Apply 30%'));

        expect(screen.getByTestId('total')).toHaveTextContent('66');
        expect(screen.getByTestId('discount')).toHaveTextContent('19.8');
        expect(screen.getByTestId('final')).toHaveTextContent('46.2');

        fireEvent.click(screen.getByText('Remove Discount'));
        expect(screen.getByTestId('discount')).toHaveTextContent('0');
        expect(screen.getByTestId('final')).toHaveTextContent('66');
    });
});
