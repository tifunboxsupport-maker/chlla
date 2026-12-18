import { Suspense, lazy, useEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { LoadingState, SplashScreen } from "./components/common/StateViews";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import AccountLayout from "./layouts/AccountLayout";
import AdminLayout from "./layouts/AdminLayout";
import B2BLayout from "./layouts/B2BLayout";
import MainLayout from "./layouts/MainLayout";
import HomePage from "./pages/home/HomePage";
import AdminRoute from "./routes/AdminRoute";
import B2BRoute from "./routes/B2BRoute";
import ProtectedRoute from "./routes/ProtectedRoute";

const VehicleSearchPage = lazy(() => import("./pages/vehicles/VehicleSearchPage"));
const VehicleDetailsPage = lazy(() => import("./pages/vehicles/VehicleDetailsPage"));
const VehicleBookPage = lazy(() => import("./pages/vehicles/VehicleBookPage"));
const HotelsPage = lazy(() => import("./pages/hotels/HotelsPage"));
const ToursPage = lazy(() => import("./pages/tours/ToursPage"));
const TourDetailsPage = lazy(() => import("./pages/tours/TourDetailsPage"));
const TourBookPage = lazy(() => import("./pages/tours/TourBookPage"));

const ServiceLandingPage = lazy(() => import("./pages/cms/ServiceLandingPage"));
const DestinationsPage = lazy(() => import("./pages/cms/DestinationsPage"));
const DestinationDetailsPage = lazy(() => import("./pages/cms/DestinationDetailsPage"));
const CmsInfoPage = lazy(() => import("./pages/cms/CmsInfoPage"));
const ContactPage = lazy(() => import("./pages/cms/ContactPage"));
const NotFoundPage = lazy(() => import("./pages/cms/NotFoundPage"));

const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("./pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./pages/auth/ResetPasswordPage"));

const CustomerDashboardPage = lazy(() => import("./pages/profile/CustomerDashboardPage"));
const MyBookingsPage = lazy(() => import("./pages/bookings/MyBookingsPage"));
const BookingDetailsPage = lazy(() => import("./pages/bookings/BookingDetailsPage"));
const PaymentHistoryPage = lazy(() => import("./pages/profile/PaymentHistoryPage"));
const NotificationsPage = lazy(() => import("./pages/profile/NotificationsPage"));
const SupportTicketsPage = lazy(() => import("./pages/profile/SupportTicketsPage"));
const MyReviewsPage = lazy(() => import("./pages/profile/MyReviewsPage"));
const WishlistPage = lazy(() => import("./pages/profile/WishlistPage"));
const CustomerProfilePage = lazy(() => import("./pages/profile/CustomerProfilePage"));
const SavedAddressesPage = lazy(() => import("./pages/profile/SavedAddressesPage"));
const AccountSettingsPage = lazy(() => import("./pages/profile/AccountSettingsPage"));

const AdminLoginPage = lazy(() => import("./pages/admin/AdminLoginPage"));
const AdminDashboardPage = lazy(() => import("./pages/admin/AdminDashboardPage"));
const AdminAnalyticsPage = lazy(() => import("./pages/admin/AdminAnalyticsPage"));
const AdminBookingsPage = lazy(() => import("./pages/admin/AdminBookingsPage"));
const AdminFleetPage = lazy(() => import("./pages/admin/AdminFleetPage"));
const AdminHotelsPage = lazy(() => import("./pages/admin/AdminHotelsPage"));
const AdminToursPage = lazy(() => import("./pages/admin/AdminToursPage"));
const AdminSupportPage = lazy(() => import("./pages/admin/AdminSupportPage"));
const AdminCustomersPage = lazy(() => import("./pages/admin/AdminCustomersPage"));
const AdminLeadsPage = lazy(() => import("./pages/admin/AdminLeadsPage"));
const AdminB2BPage = lazy(() => import("./pages/admin/AdminB2BPage"));
const AdminPayoutsPage = lazy(() => import("./pages/admin/AdminPayoutsPage"));
const AdminFinancePage = lazy(() => import("./pages/admin/AdminFinancePage"));
const AdminCmsPage = lazy(() => import("./pages/admin/AdminCmsPage"));
const AdminNotificationsPage = lazy(() => import("./pages/admin/AdminNotificationsPage"));
const AdminPromotionsPage = lazy(() => import("./pages/admin/AdminPromotionsPage"));
const AdminReviewsPage = lazy(() => import("./pages/admin/AdminReviewsPage"));
const AdminStaffPage = lazy(() => import("./pages/admin/AdminStaffPage"));
const AdminLogsPage = lazy(() => import("./pages/admin/AdminLogsPage"));

const B2BLoginPage = lazy(() => import("./pages/b2b/B2BLoginPage"));
const B2BRegisterPage = lazy(() => import("./pages/b2b/B2BRegisterPage"));
const B2BDashboardPage = lazy(() => import("./pages/b2b/B2BDashboardPage"));
const B2BCustomersPage = lazy(() => import("./pages/b2b/B2BCustomersPage"));
const B2BCataloguePage = lazy(() => import("./pages/b2b/B2BCataloguePage"));
const B2BBookingsPage = lazy(() => import("./pages/b2b/B2BBookingsPage"));
const B2BPaymentsPage = lazy(() => import("./pages/b2b/B2BPaymentsPage"));
const B2BEarningsPage = lazy(() => import("./pages/b2b/B2BEarningsPage"));
const B2BReportsPage = lazy(() => import("./pages/b2b/B2BReportsPage"));
const B2BProfilePage = lazy(() => import("./pages/b2b/B2BProfilePage"));

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [fadingSplash, setFadingSplash] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFadingSplash(true), 700);
    const hideTimer = setTimeout(() => setShowSplash(false), 1000);
    // Preload primary bottom-nav routes for instant transitions
    const preloadTimer = setTimeout(() => {
      import("./pages/vehicles/VehicleSearchPage");
      import("./pages/tours/ToursPage");
      import("./pages/tours/TourDetailsPage");
      import("./pages/profile/CustomerProfilePage");
    }, 300);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
      clearTimeout(preloadTimer);
    };
  }, []);

  return (
    <BrowserRouter>
      {showSplash && <SplashScreen fading={fadingSplash} />}
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<LoadingState fullScreen />}>
            <Routes>
              <Route element={<MainLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/vehicles" element={<VehicleSearchPage />} />
                <Route path="/vehicles/:id" element={<VehicleDetailsPage />} />
                <Route path="/vehicles/:id/book" element={<VehicleBookPage />} />
                <Route path="/hotels" element={<HotelsPage />} />
                <Route path="/tours" element={<ToursPage />} />
                <Route path="/tours/:id" element={<TourDetailsPage />} />
                <Route path="/tours/:id/book" element={<TourBookPage />} />

                {/* Varanasi & Outstation SEO Service Landing Pages */}
                <Route
                  path="/taxi-service-in-varanasi"
                  element={<ServiceLandingPage slug="taxi-service-in-varanasi" />}
                />
                <Route
                  path="/cab-service-in-varanasi"
                  element={<ServiceLandingPage slug="cab-service-in-varanasi" />}
                />
                <Route
                  path="/varanasi-airport-taxi"
                  element={<ServiceLandingPage slug="varanasi-airport-taxi" />}
                />
                <Route
                  path="/varanasi-local-sightseeing"
                  element={<ServiceLandingPage slug="varanasi-local-sightseeing" />}
                />
                <Route
                  path="/varanasi-to-ayodhya-taxi"
                  element={<ServiceLandingPage slug="varanasi-to-ayodhya-taxi" />}
                />
                <Route
                  path="/varanasi-to-prayagraj-taxi"
                  element={<ServiceLandingPage slug="varanasi-to-prayagraj-taxi" />}
                />
                <Route
                  path="/varanasi-to-bodh-gaya-tour"
                  element={<ServiceLandingPage slug="varanasi-to-bodh-gaya-tour" />}
                />
                <Route
                  path="/tempo-traveller-bus-rental-varanasi"
                  element={<ServiceLandingPage slug="tempo-traveller-bus-rental-varanasi" />}
                />
                <Route
                  path="/outstation-taxi-varanasi"
                  element={<ServiceLandingPage slug="outstation-taxi-varanasi" />}
                />

                {/* Destinations & Informational CMS Pages */}
                <Route path="/destinations" element={<DestinationsPage />} />
                <Route path="/destinations/:slug" element={<DestinationDetailsPage />} />
                <Route path="/about-us" element={<CmsInfoPage slug="about-us" />} />
                <Route path="/contact-us" element={<ContactPage />} />
                <Route path="/privacy-policy" element={<CmsInfoPage slug="privacy-policy" />} />
                <Route
                  path="/terms-and-conditions"
                  element={<CmsInfoPage slug="terms-and-conditions" />}
                />
                <Route
                  path="/cancellation-refund-policy"
                  element={<CmsInfoPage slug="cancellation-refund-policy" />}
                />

                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                <Route
                  path="/account"
                  element={
                    <ProtectedRoute>
                      <AccountLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<CustomerDashboardPage />} />
                  <Route path="bookings" element={<MyBookingsPage />} />
                  <Route path="bookings/:id" element={<BookingDetailsPage />} />
                  <Route path="payments" element={<PaymentHistoryPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="support" element={<SupportTicketsPage />} />
                  <Route path="reviews" element={<MyReviewsPage />} />
                  <Route path="wishlist" element={<WishlistPage />} />
                  <Route path="profile" element={<CustomerProfilePage />} />
                  <Route path="addresses" element={<SavedAddressesPage />} />
                  <Route path="settings" element={<AccountSettingsPage />} />
                </Route>
              </Route>

              <Route path="/b2b/login" element={<B2BLoginPage />} />
              <Route path="/b2b/register" element={<B2BRegisterPage />} />
              <Route
                path="/b2b"
                element={
                  <B2BRoute>
                    <B2BLayout />
                  </B2BRoute>
                }
              >
                <Route index element={<B2BDashboardPage />} />
                <Route path="customers" element={<B2BCustomersPage />} />
                <Route path="catalogue" element={<B2BCataloguePage />} />
                <Route path="bookings" element={<B2BBookingsPage />} />
                <Route path="payments" element={<B2BPaymentsPage />} />
                <Route path="earnings" element={<B2BEarningsPage />} />
                <Route path="reports" element={<B2BReportsPage />} />
                <Route path="profile" element={<B2BProfilePage />} />
              </Route>

              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminLayout />
                  </AdminRoute>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route
                  path="analytics"
                  element={
                    <AdminRoute permission="reports.read">
                      <AdminAnalyticsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="bookings"
                  element={
                    <AdminRoute permission="bookings.read">
                      <AdminBookingsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="fleet"
                  element={
                    <AdminRoute permission="vehicles.read">
                      <AdminFleetPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="hotels"
                  element={
                    <AdminRoute permission="hotels.read">
                      <AdminHotelsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="tours"
                  element={
                    <AdminRoute permission="tours.read">
                      <AdminToursPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="support"
                  element={
                    <AdminRoute permission="support.read">
                      <AdminSupportPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="leads"
                  element={
                    <AdminRoute permission="bookings.read">
                      <AdminLeadsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="customers"
                  element={
                    <AdminRoute permission="customers.read">
                      <AdminCustomersPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="b2b"
                  element={
                    <AdminRoute permission="b2b.read">
                      <AdminB2BPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="payouts"
                  element={
                    <AdminRoute permission="b2b.read">
                      <AdminPayoutsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="finance"
                  element={
                    <AdminRoute permission="payments.read">
                      <AdminFinancePage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="cms"
                  element={
                    <AdminRoute permission="settings.manage">
                      <AdminCmsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="notifications"
                  element={
                    <AdminRoute permission="notifications.read">
                      <AdminNotificationsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="promotions"
                  element={
                    <AdminRoute permission="marketing.manage">
                      <AdminPromotionsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="reviews"
                  element={
                    <AdminRoute permission="reviews.read">
                      <AdminReviewsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="staff"
                  element={
                    <AdminRoute permission="users.read">
                      <AdminStaffPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="logs"
                  element={
                    <AdminRoute permission="audit.read">
                      <AdminLogsPage />
                    </AdminRoute>
                  }
                />
              </Route>

              <Route element={<MainLayout />}>
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
