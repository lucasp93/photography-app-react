export const photoSizesArray = ['9x13', '10x15', '11x15', '13x13', '13x18', '13x19', '15x20', 'A4', '20x30', '25x25', '25x33', '25x38', '28x36', 'A3', '30x40', '30x45', '40x50', 'A2', '40x60', '50x60', '60x90']
export const PhotoPriceArray = [
    { 'size': '9x13', 'price': 10 },
    { 'size': '10x15', 'price': 12 },
    { 'size': '11x15', 'price': 14 },
    { 'size': '13x13', 'price': 16 },
    { 'size': '13x18', 'price': 18 },
    { 'size': '13x19', 'price': 20 },
    { 'size': '15x20', 'price': 22 },
    { 'size': 'A4', 'price': 24 },
    { 'size': '20x30', 'price': 26 },
    { 'size': '25x25', 'price': 28 },
    { 'size': '25x33', 'price': 30 },
    { 'size': '25x38', 'price': 32 },
    { 'size': '28x36', 'price': 34 },
    { 'size': 'A3', 'price': 36 },
    { 'size': '30x40', 'price': 38 },
    { 'size': '30x45', 'price': 40 },
    { 'size': '40x50', 'price': 42 },
    { 'size': 'A2', 'price': 44 },
    { 'size': '40x60', 'price': 46 },
    { 'size': '50x60', 'price': 48 },
    { 'size': '60x90', 'price': 50 },
]

export const OrderStatusArray = ['pending', 'confirmed', 'cancelled', 'completed', 'delivered'];

export const ALBUM_EVENT_TYPES = ['weddings', 'birthday', 'family', 'business', 'maternity', 'newborn'] as const;

export const FEATURED_CAROUSEL_LIMIT = 12;

export const SETTING_TYPES = ['orders', 'albums', 'users', 'contact', 'brands'] as const;

export const STUDIO_EMAIL = 'hello@test.com';
export const STUDIO_PHONE = '+1 (555) 234-5678';
export const STUDIO_LOCATION = '123 Creative Studio Way, New York, NY 10001';

export const languageOptions = [
    { label: 'English', value: 'en' },
    { label: 'Spanish', value: 'es' }
]

// navigation menu
export const NavPages = [
    {
        labelKey: 'header.portfolio',
        path: '/portfolio',
        items: [
            { labelKey: 'header.weddings', path: '/portfolio/weddings' },
            { labelKey: 'header.birthday', path: '/portfolio/birthday' },
            { labelKey: 'header.family', path: '/portfolio/family' },
            { labelKey: 'header.business', path: '/portfolio/business' },
            { labelKey: 'header.maternity', path: '/portfolio/maternity' },
            { labelKey: 'header.newborn', path: '/portfolio/newborn' },
        ]
    },
    {
        labelKey: 'header.info',
        path: '/info',
        items: [
            { labelKey: 'header.experience', path: '/info/experience' },
            { labelKey: 'header.testimonials', path: '/info/testimonials' }
        ]
    },
    { labelKey: 'header.aboutMe', path: '/about-me' },
    { labelKey: 'header.contact', path: '/contact' }
];

// user hide nav menu
export const HideNavMenu = [
    '/login',
    '/register',
    '/forgot-password',
    '/users',
    '/orders',
    //'/photos/create',
    '/albums/edit',
    //'/albums/create',
    '/reset-password',
    '/checkout',
];

export const AdminSettings = ['Users', 'Albums', 'Photos', 'Featured', 'Orders', 'Reservations', 'Discounts', 'Announcements', 'Statistics', 'Settings', 'Login', 'Logout'];

export const UserSettings = ['MyOrders', 'MyReservations', 'Favourites', 'Logout'];