import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrandCarousel } from './BrandCarousel';

jest.mock('swiper/react', () => ({
    Swiper: ({ children }: { children: React.ReactNode }) => (
        <div data-testid="brand-swiper">{children}</div>
    ),
    SwiperSlide: ({ children }: { children: React.ReactNode }) => (
        <div data-testid="brand-swiper-slide">{children}</div>
    ),
}));

jest.mock('swiper/modules', () => ({
    Navigation: {},
    Autoplay: {},
}));

jest.mock('swiper/css', () => ({}));
jest.mock('swiper/css/navigation', () => ({}));

describe('BrandCarousel', () => {
    test('renders nothing when brands list is empty', () => {
        const { container } = render(<BrandCarousel brands={[]} />);
        expect(container.firstChild).toBeNull();
    });

    test('renders brand images wrapped in links that open in a new tab', () => {
        render(
            <BrandCarousel
                brands={[
                    {
                        id: '1',
                        name: 'Canon',
                        image_url: 'https://example.com/canon.png',
                        link_url: 'https://www.canon.com',
                    },
                    {
                        id: '2',
                        name: 'Sony',
                        image_url: 'https://example.com/sony.png',
                        link_url: 'https://www.sony.com',
                    },
                ]}
            />
        );

        const canonLink = screen.getByRole('link', { name: 'Canon' });
        expect(canonLink).toHaveAttribute('href', 'https://www.canon.com');
        expect(canonLink).toHaveAttribute('target', '_blank');
        expect(canonLink).toHaveAttribute('rel', 'noopener noreferrer');
        expect(screen.getByAltText('Canon')).toHaveAttribute(
            'src',
            'https://example.com/canon.png'
        );
        expect(screen.getAllByTestId('brand-swiper-slide')).toHaveLength(2);
    });
});
