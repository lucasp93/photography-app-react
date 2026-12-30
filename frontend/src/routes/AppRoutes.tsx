import { Routes, Route, Navigate } from 'react-router-dom';
import HomePage from '../pages/HomePage';
import AlbumsPage from '../pages/AlbumsPage';
import ContactPage from '../pages/ContactPage';
import { AlbumPhotosPage } from '../pages/AlbumPhotosPage';
import { ExperiencePage } from '../pages/ExperiencePage';
import { TestimonialsPage } from '../pages/TestimonialsPage';
import { FormPage } from '../pages/FormPage';
import { LoginPage } from '../pages/LoginPage';
import { SignUpPage } from '../pages/SignUpPage';
import { ResetPasswordConfirmPage } from '../pages/ResetPasswordConfirmPage';
import { AlbumListPage } from '../pages/AlbumListPage';
import { UserListPage } from '../pages/UserListPage';
import { PhotoListPage } from '../pages/PhotoListPage';
import { ProtectedRoute } from '../routes/ProtectedRoute';
import { OrderListPage } from '../pages/AdminOrderListPage';
import { ResetPasswordRequestPage } from '../pages/ResetPasswordRequestPage';
import { FavouritesPage } from '../pages/FavoritesPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { StatisticsPage } from '../pages/StatisticsPage';
import { AboutMe } from '../pages/AboutMe';
import { UserOrderListPage } from '../pages/UserOrderListPage';
import { DiscountListPage } from '../pages/DiscountListPage';
import { AnnouncementListPage } from '../pages/AnnouncementListPage';
import { SettingsPage } from '../pages/SettingsPage';
import { FeaturedPhotosPage } from '../pages/FeaturedPhotosPage';
import { ReservationPage } from '../pages/ReservationPage';
import { AdminReservationListPage } from '../pages/AdminReservationListPage';
import { UserReservationListPage } from '../pages/UserReservationListPage';

function AppRoutes() {
    return (
        <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            <Route path="/portfolio/:event_name" element={<AlbumsPage />} />
            <Route path='/contact' element={<ContactPage />} />
            <Route path='/info/experience' element={<ExperiencePage />} />
            <Route path='/info/testimonials' element={<TestimonialsPage />} />
            <Route path="/albums/:album_id" element={<AlbumPhotosPage />} />
            <Route path='/password/reset/confirm/:uid/:token' element={<ResetPasswordConfirmPage />} />
            <Route path='/password/reset' element={<ResetPasswordRequestPage />} />
            <Route path='/login' element={<LoginPage />} />
            <Route path='/signup' element={<SignUpPage />} />
            <Route path='/checkout/cart' element={<CheckoutPage />} />
            <Route path='/about-me' element={<AboutMe />} />
            <Route element={<ProtectedRoute redirectTo="/login" />}>
                <Route path='/reservations' element={<ReservationPage />} />
            </Route>
            {/* Protected Routes Group */}
            {/* Unauthenticated users attempting to access any child route will be redirected to "/" */}
            <Route element={<ProtectedRoute redirectTo="/" />}>
                <Route path='/my-orders' element={<UserOrderListPage />} />
                <Route path='/my-reservations' element={<UserReservationListPage />} />
                <Route path='/admin/albums' element={<AlbumListPage />} />
                <Route path='/admin/photos' element={<PhotoListPage />} />
                <Route path='/admin/users' element={<UserListPage />} />
                <Route path='/admin/orders' element={<OrderListPage />} />
                <Route path='/admin/reservations' element={<AdminReservationListPage />} />
                <Route path='/admin/discounts' element={<DiscountListPage />} />
                <Route path='/admin/settings' element={<SettingsPage />} />
                <Route path='/admin/featured' element={<FeaturedPhotosPage />} />
                <Route path='/admin/announcements' element={<AnnouncementListPage />} />
                <Route path='/albums/create/:event' element={<FormPage target={"album"} action={"create"} />} />
                <Route path='/albums/edit/:id' element={<FormPage target={"album"} action={"update"} />} />
                <Route path="/photos/create/:album_id" element={<FormPage target={"photo"} action={"create"} />} />
                <Route path='/favourites' element={<FavouritesPage />} />
                <Route path='/admin/statistics' element={<StatisticsPage />} />
            </Route>
        </Routes>
    )
}

export default AppRoutes;