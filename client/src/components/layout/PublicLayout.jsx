import { Wrench } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SETTINGS_PREVIEW_KEY, useSettings, useSettingsMeta } from '../../context/SettingsContext';
import FestivalOverlay from '../festival/FestivalOverlay';
import FestivalWelcomePopup from '../festival/FestivalWelcomePopup';
import FloatingActions from './FloatingActions';
import Footer from './Footer';
import Navbar from './Navbar';
import TopAnnouncementBar from './TopAnnouncementBar';

export default function PublicLayout({ children, hideMobileChrome = false }) {
  const features = useSettings('features');
  const site = useSettings('site');
  const { role } = useAuth();
  const { isPreviewMode } = useSettingsMeta();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const maintenance = features?.maintenanceMode;
  const allowBypass =
    pathname.startsWith('/login') ||
    (maintenance?.allowAdmins !== false && role === 'admin');
  const showMaintenance = Boolean(maintenance?.enabled && !allowBypass);

  const exitPreview = () => {
    try {
      localStorage.removeItem(SETTINGS_PREVIEW_KEY);
    } catch {
      // ignore
    }
    navigate(pathname, { replace: true });
    window.location.reload();
  };

  if (showMaintenance) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-md rounded-card border border-blue-200 bg-white p-8 shadow-card">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Wrench size={26} />
          </div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">
            {site?.brand || 'Loga ML'} Under Maintenance
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {maintenance.message ||
              'We are performing scheduled maintenance and will be back shortly.'}
          </p>
          <div className="mt-6">
            <Link to="/login" className="text-xs font-semibold text-blue-600 hover:underline">
              Admin Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-btn focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      {isPreviewMode && (
        <div className="no-print relative z-40 flex items-center justify-center gap-4 bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950">
          <span>Preview Mode — showing unsaved draft or festival theme</span>
          <button
            type="button"
            onClick={exitPreview}
            className="rounded bg-slate-950 px-2.5 py-0.5 text-white hover:bg-slate-800"
          >
            Exit Preview
          </button>
        </div>
      )}

      <FestivalOverlay />
      <FestivalWelcomePopup />

      <div className={hideMobileChrome ? 'hidden md:contents' : 'contents'}>
        <TopAnnouncementBar />
        <Navbar />
      </div>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <div className={hideMobileChrome ? 'hidden md:block' : ''}>
        <Footer />
        <FloatingActions />
      </div>
    </div>
  );
}
