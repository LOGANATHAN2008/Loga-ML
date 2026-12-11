import { MotionConfig } from 'framer-motion';
import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import ProtectedRoute from './components/auth/ProtectedRoute';
import PublicLayout from './components/layout/PublicLayout';
import InstallPrompt from './components/pwa/InstallPrompt';
import PwaUpdatePrompt from './components/pwa/PwaUpdatePrompt';
import CookieConsent from './components/ui/CookieConsent';
import TermsUpdateModal from './components/ui/TermsUpdateModal';
import { PUBLIC_ROUTES } from './config/routes.config';
import { useActiveFestival, useSettings } from './context/SettingsContext';
import HomePage from './pages/HomePage';
import { savePendingReferralCode } from './utils/referral';

const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const FaqPage = lazy(() => import('./pages/FaqPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const PackageDetailsPage = lazy(() => import('./pages/PackageDetailsPage'));
const PackagesPage = lazy(() => import('./pages/PackagesPage'));
const PortfolioDetailsPage = lazy(() => import('./pages/PortfolioDetailsPage'));
const PortfolioPage = lazy(() => import('./pages/PortfolioPage'));
const ServiceDetailsPage = lazy(() => import('./pages/ServiceDetailsPage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const SitemapPage = lazy(() => import('./pages/SitemapPage'));
const TemplateViewerPage = lazy(() => import('./pages/TemplateViewerPage'));
const TemplatesPage = lazy(() => import('./pages/TemplatesPage'));
const TestimonialsPage = lazy(() => import('./pages/TestimonialsPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const BookPage = lazy(() => import('./pages/booking/BookPage'));
const BookSuccessPage = lazy(() => import('./pages/booking/BookSuccessPage'));
const CheckoutPage = lazy(() => import('./pages/checkout/CheckoutPage'));
const CustomerBookingsPage = lazy(() => import('./pages/dashboard/CustomerBookingsPage'));
const CustomerInboxPage = lazy(() => import('./pages/dashboard/CustomerInboxPage'));
const CustomerOrdersPage = lazy(() => import('./pages/dashboard/CustomerOrdersPage'));
const CustomerOverviewPage = lazy(() => import('./pages/dashboard/CustomerOverviewPage'));
const CustomerProjectsPage = lazy(() => import('./pages/dashboard/CustomerProjectsPage'));
const ProfileSettingsPage = lazy(() => import('./pages/dashboard/ProfileSettingsPage'));
const ProjectTrackingPage = lazy(() => import('./pages/dashboard/ProjectTrackingPage'));
const DeveloperDashboardPage = lazy(() => import('./pages/developer/DeveloperDashboardPage'));
const CookiePolicyPage = lazy(() => import('./pages/legal/CookiePolicyPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/legal/PrivacyPolicyPage'));
const RefundPolicyPage = lazy(() => import('./pages/legal/RefundPolicyPage'));
const TermsOfServicePage = lazy(() => import('./pages/legal/TermsOfServicePage'));

const PUBLIC_PAGE_COMPONENTS = {
  '/': HomePage,
  '/about': AboutPage,
  '/portfolio': PortfolioPage,
  '/templates': TemplatesPage,
  '/testimonials': TestimonialsPage,
  '/services': ServicesPage,
  '/packages': PackagesPage,
  '/book': BookPage,
  '/contact': ContactPage,
  '/faq': FaqPage,
  '/login': LoginPage,
  '/register': RegisterPage,
  '/privacy-policy': PrivacyPolicyPage,
  '/terms-of-service': TermsOfServicePage,
  '/cookie-policy': CookiePolicyPage,
  '/refund-policy': RefundPolicyPage,
  '/sitemap': SitemapPage,
};

function RouteFallback() {
  const activeFestival = useActiveFestival();
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
      {activeFestival ? (
        <span className="text-3xl animate-bounce" aria-hidden="true">
          {activeFestival.emoji || '✨'}
        </span>
      ) : null}
      <div
        className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200"
        style={{ borderTopColor: 'rgb(var(--color-primary))' }}
      />
      {activeFestival && (
        <p className="text-xs font-semibold opacity-75">{activeFestival.greetingTitle}</p>
      )}
    </div>
  );
}

function ScrollToTop() {
  const { pathname, hash, search } = useLocation();
  useEffect(() => {
    const refParam = new URLSearchParams(search || '').get('ref');
    if (refParam) {
      savePendingReferralCode(refParam);
    }
  }, [search]);

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const theme = useSettings('theme');
  return (
    <MotionConfig reducedMotion={theme?.animations?.enabled === false ? 'always' : 'user'}>
      <ScrollToTop />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Registered Public Routes (single source of truth in routes.config.js) */}
          {PUBLIC_ROUTES.map((route) => {
            const PageComponent = PUBLIC_PAGE_COMPONENTS[route.path];
            if (!PageComponent) return null;
            return (
              <Route
                key={route.path}
                path={route.path}
                element={
                  <PublicLayout hideMobileChrome={Boolean(route.hideMobileChrome)}>
                    <PageComponent />
                  </PublicLayout>
                }
              />
            );
          })}

          {/* Dynamic Public Detail Pages */}
          <Route path="/services/:slug" element={<PublicLayout><ServiceDetailsPage /></PublicLayout>} />
          <Route path="/packages/:slug" element={<PublicLayout><PackageDetailsPage /></PublicLayout>} />
          <Route path="/portfolio/:slug" element={<PublicLayout><PortfolioDetailsPage /></PublicLayout>} />

          {/* Booking Confirmation (Private) */}
          <Route path="/book/success/:code" element={<PublicLayout><BookSuccessPage /></PublicLayout>} />

          {/* Checkout (Authenticated + Verified Email) */}
          <Route
            path="/checkout/:slug"
            element={
              <PublicLayout>
                <ProtectedRoute requireVerified>
                  <CheckoutPage />
                </ProtectedRoute>
              </PublicLayout>
            }
          />

          {/* Customer Dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute roles={['customer', 'admin']}>
                <CustomerOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/inbox"
            element={
              <ProtectedRoute roles={['customer', 'admin']}>
                <CustomerInboxPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/bookings"
            element={
              <ProtectedRoute roles={['customer', 'admin']}>
                <CustomerBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/orders"
            element={
              <ProtectedRoute roles={['customer', 'admin']}>
                <CustomerOrdersPage mode="orders" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/payments"
            element={
              <ProtectedRoute roles={['customer', 'admin']}>
                <CustomerOrdersPage mode="payments" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/projects"
            element={
              <ProtectedRoute roles={['customer', 'admin']}>
                <CustomerProjectsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/projects/:id"
            element={
              <ProtectedRoute roles={['customer', 'developer', 'admin']}>
                <ProjectTrackingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/profile"
            element={
              <ProtectedRoute roles={['customer', 'developer', 'admin']}>
                <ProfileSettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Developer Dashboard */}
          <Route
            path="/developer"
            element={
              <ProtectedRoute roles={['developer', 'admin']}>
                <DeveloperDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Dashboard */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Short & Standalone Template Preview Routes (e.g. /hotel-01, /college-01, /portfolio-01) */}
          <Route path="/templates/:templateSlug" element={<TemplateViewerPage />} />
          <Route path="/:templateSlug" element={<TemplateViewerPage />} />

          {/* 404 */}
          <Route path="*" element={<PublicLayout><NotFoundPage /></PublicLayout>} />
        </Routes>
      </Suspense>
      <CookieConsent />
      <TermsUpdateModal />
      <InstallPrompt />
      <PwaUpdatePrompt />
    </MotionConfig>
  );
}
