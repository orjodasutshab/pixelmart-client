import { Suspense, lazy, useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { PublicLayout } from './components/PublicLayout';
import { RequireAuth } from './components/RouteGuards';
import { ErrorBoundary, LoadingPage } from './components/StateViews';
import { AppProvider } from './context/AppContext';
import { RealtimeProvider } from './context/RealtimeContext';
import { HomePage } from './views/HomePage';

// Route-level code splitting so initial load only ships the homepage shell (not dashboards/Recharts)
const ExplorePage = lazy(() => import('./views/ExplorePage').then((m) => ({ default: m.ExplorePage })));
const ProductDetailsPage = lazy(() => import('./views/ProductDetailsPage').then((m) => ({ default: m.ProductDetailsPage })));
const CreatorProfilePage = lazy(() => import('./views/CreatorAndComparePages').then((m) => ({ default: m.CreatorProfilePage })));
const ComparePage = lazy(() => import('./views/CreatorAndComparePages').then((m) => ({ default: m.ComparePage })));
const BecomeSellerPage = lazy(() => import('./views/BecomeSellerPage').then((m) => ({ default: m.BecomeSellerPage })));
const SellerJoinPage = lazy(() => import('./views/SellerJoinPage').then((m) => ({ default: m.SellerJoinPage })));
const AboutPage = lazy(() => import('./views/InfoPages').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./views/InfoPages').then((m) => ({ default: m.ContactPage })));
const PrivacyPage = lazy(() => import('./views/InfoPages').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('./views/InfoPages').then((m) => ({ default: m.TermsPage })));
const UnauthorizedPage = lazy(() => import('./views/InfoPages').then((m) => ({ default: m.UnauthorizedPage })));
const NotFoundPage = lazy(() => import('./views/InfoPages').then((m) => ({ default: m.NotFoundPage })));
const LoginPage = lazy(() => import('./views/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./views/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const CheckoutPage = lazy(() => import('./views/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const PaymentSuccessPage = lazy(() => import('./views/PaymentResultPages').then((m) => ({ default: m.PaymentSuccessPage })));
const PaymentFailedPage = lazy(() => import('./views/PaymentResultPages').then((m) => ({ default: m.PaymentFailedPage })));
const PaymentCancelledPage = lazy(() => import('./views/PaymentResultPages').then((m) => ({ default: m.PaymentCancelledPage })));

const DashboardLayout = lazy(() => import('./components/DashboardLayout').then((m) => ({ default: m.DashboardLayout })));
const BuyerOverviewPage = lazy(() => import('./views/dashboard/BuyerDashboard').then((m) => ({ default: m.BuyerOverviewPage })));
const BuyerPurchasesPage = lazy(() => import('./views/dashboard/BuyerDashboard').then((m) => ({ default: m.BuyerPurchasesPage })));
const BuyerDownloadsPage = lazy(() => import('./views/dashboard/BuyerDashboard').then((m) => ({ default: m.BuyerDownloadsPage })));
const BuyerReviewsPage = lazy(() => import('./views/dashboard/BuyerDashboard').then((m) => ({ default: m.BuyerReviewsPage })));
const BuyerWishlistPage = lazy(() => import('./views/dashboard/BuyerDashboard').then((m) => ({ default: m.BuyerWishlistPage })));
const BuyerProfilePage = lazy(() => import('./views/dashboard/BuyerDashboard').then((m) => ({ default: m.BuyerProfilePage })));
const SharedProfilePage = lazy(() => import('./views/dashboard/BuyerDashboard').then((m) => ({ default: m.SharedProfilePage })));

const SellerOverviewPage = lazy(() => import('./views/dashboard/SellerDashboard').then((m) => ({ default: m.SellerOverviewPage })));
const SellerProductsPage = lazy(() => import('./views/dashboard/SellerDashboard').then((m) => ({ default: m.SellerProductsPage })));
const SellerAddProductPage = lazy(() => import('./views/dashboard/SellerDashboard').then((m) => ({ default: m.SellerAddProductPage })));
const SellerSalesPage = lazy(() => import('./views/dashboard/SellerDashboard').then((m) => ({ default: m.SellerSalesPage })));
const SellerEarningsPage = lazy(() => import('./views/dashboard/SellerDashboard').then((m) => ({ default: m.SellerEarningsPage })));
const SellerReportsPage = lazy(() => import('./views/dashboard/SellerDashboard').then((m) => ({ default: m.SellerReportsPage })));
const SellerReviewsPage = lazy(() => import('./views/dashboard/SellerDashboard').then((m) => ({ default: m.SellerReviewsPage })));
const SellerProfilePage = lazy(() => import('./views/dashboard/SellerDashboard').then((m) => ({ default: m.SellerProfilePage })));

const AdminOverviewPage = lazy(() => import('./views/dashboard/AdminDashboard').then((m) => ({ default: m.AdminOverviewPage })));
const AdminUsersPage = lazy(() => import('./views/dashboard/AdminDashboard').then((m) => ({ default: m.AdminUsersPage })));
const AdminSellersPage = lazy(() => import('./views/dashboard/AdminDashboard').then((m) => ({ default: m.AdminSellersPage })));
const AdminProductsPage = lazy(() => import('./views/dashboard/AdminDashboard').then((m) => ({ default: m.AdminProductsPage })));
const AdminOrdersPage = lazy(() => import('./views/dashboard/AdminDashboard').then((m) => ({ default: m.AdminOrdersPage })));
const AdminPaymentsPage = lazy(() => import('./views/dashboard/AdminDashboard').then((m) => ({ default: m.AdminPaymentsPage })));
const AdminReviewsPage = lazy(() => import('./views/dashboard/AdminDashboard').then((m) => ({ default: m.AdminReviewsPage })));
const AdminCategoriesPage = lazy(() => import('./views/dashboard/AdminDashboard').then((m) => ({ default: m.AdminCategoriesPage })));
const AdminCouponsPage = lazy(() => import('./views/dashboard/AdminDashboard').then((m) => ({ default: m.AdminCouponsPage })));
const AdminReferralsPage = lazy(() => import('./views/dashboard/AdminDashboard').then((m) => ({ default: m.AdminReferralsPage })));
const AdminActivityLogsPage = lazy(() => import('./views/dashboard/AdminDashboard').then((m) => ({ default: m.AdminActivityLogsPage })));
const RewardsPage = lazy(() => import('./views/dashboard/RewardsPage').then((m) => ({ default: m.RewardsPage })));
const MessagesPage = lazy(() => import('./views/dashboard/MessagesPage').then((m) => ({ default: m.MessagesPage })));
const SupportPage = lazy(() => import('./views/dashboard/SupportPage').then((m) => ({ default: m.SupportPage })));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AppProvider>
          <RealtimeProvider>
            <BrowserRouter>
            <ScrollToTop />
            <Toaster position="bottom-right" richColors closeButton />
            <Suspense fallback={<LoadingPage label="Loading..." />}>
              <Routes>
                {/* Public & Shared Storefront Shell */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/explore" element={<ExplorePage />} />
                  <Route path="/products/:id" element={<ProductDetailsPage />} />
                  <Route path="/creators/:id" element={<CreatorProfilePage />} />
                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/become-a-seller" element={<BecomeSellerPage />} />
                  <Route path="/sell-on-pixelmart" element={<BecomeSellerPage />} />
                  <Route path="/seller-join" element={<SellerJoinPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/unauthorized" element={<UnauthorizedPage />} />

                  {/* Protected Shared Pages */}
                  <Route
                    path="/profile"
                    element={
                      <RequireAuth>
                        <SharedProfilePage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/checkout"
                    element={
                      <RequireAuth>
                        <CheckoutPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/payment/success"
                    element={
                      <RequireAuth>
                        <PaymentSuccessPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/payment/failed"
                    element={
                      <RequireAuth>
                        <PaymentFailedPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="/payment/cancelled"
                    element={
                      <RequireAuth>
                        <PaymentCancelledPage />
                      </RequireAuth>
                    }
                  />

                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Buyer Dashboard */}
                <Route
                  path="/dashboard/buyer"
                  element={
                    <RequireAuth roles={['buyer']}>
                      <DashboardLayout role="buyer" />
                    </RequireAuth>
                  }
                >
                  <Route index element={<BuyerOverviewPage />} />
                  <Route path="purchases" element={<BuyerPurchasesPage />} />
                  <Route path="downloads" element={<BuyerDownloadsPage />} />
                  <Route path="reviews" element={<BuyerReviewsPage />} />
                  <Route path="wishlist" element={<BuyerWishlistPage />} />
                  <Route path="rewards" element={<RewardsPage />} />
                  <Route path="messages" element={<MessagesPage />} />
                  <Route path="support" element={<SupportPage />} />
                  <Route path="profile" element={<BuyerProfilePage />} />
                </Route>

                {/* Seller Dashboard */}
                <Route
                  path="/dashboard/seller"
                  element={
                    <RequireAuth roles={['seller']}>
                      <DashboardLayout role="seller" />
                    </RequireAuth>
                  }
                >
                  <Route index element={<SellerOverviewPage />} />
                  <Route path="products" element={<SellerProductsPage />} />
                  <Route path="products/add" element={<SellerAddProductPage />} />
                  <Route path="sales" element={<SellerSalesPage />} />
                  <Route path="earnings" element={<SellerEarningsPage />} />
                  <Route path="reports" element={<SellerReportsPage />} />
                  <Route path="reviews" element={<SellerReviewsPage />} />
                  <Route path="messages" element={<MessagesPage />} />
                  <Route path="support" element={<SupportPage />} />
                  <Route path="profile" element={<SellerProfilePage />} />
                </Route>

                {/* Admin Dashboard */}
                <Route
                  path="/dashboard/admin"
                  element={
                    <RequireAuth roles={['admin']}>
                      <DashboardLayout role="admin" />
                    </RequireAuth>
                  }
                >
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                  <Route path="sellers" element={<AdminSellersPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="payments" element={<AdminPaymentsPage />} />
                  <Route path="reviews" element={<AdminReviewsPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="coupons" element={<AdminCouponsPage />} />
                  <Route path="referrals" element={<AdminReferralsPage />} />
                  <Route path="support" element={<SupportPage adminMode />} />
                  <Route path="activity" element={<AdminActivityLogsPage />} />
                </Route>
              </Routes>
            </Suspense>
          </BrowserRouter>
          </RealtimeProvider>
        </AppProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
