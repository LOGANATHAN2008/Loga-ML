import { Wrench } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SETTINGS_PREVIEW_KEY, useSettings, useSettingsMeta } from '../../context/SettingsContext';
import { isMaintenanceActive } from '../../utils/maintenance';
import FestivalOverlay from '../festival/FestivalOverlay';
import FestivalWelcomePopup from '../festival/FestivalWelcomePopup';
import FloatingActions from './FloatingActions';
import Footer from './Footer';
import MaintenanceScreen from './MaintenanceScreen';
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
  const maintenanceActive = isMaintenanceActive(maintenance);
  const isAdminBypass =
    maintenanceActive &&
    role === 'admin' &&
    maintenance?.allowAdmins !== false &&
    !pathname.startsWith('/login');
  const allowBypass =
    pathname.startsWith('/login') ||
    (maintenance?.allowAdmins !== false && role === 'admin');
  const showMaintenance = Boolean(maintenanceActive && !allowBypass);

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
    return <MaintenanceScreen maintenance={maintenance} site={site} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-btn focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      {isAdminBypass && (
        <div className="no-print relative z-40 flex flex-wrap items-center justify-center gap-3 border-b border-amber-300 bg-amber-100 px-4 py-1.5 text-xs font-semibold text-amber-950">
          <span className="inline-flex items-center gap-1.5">
            <Wrench size={13} className="text-amber-700" />
            <span>Maintenance Mode is currently ACTIVE for visitors</span>
          </span>
          <Link
            to="/admin?tab=settings_maintenance"
            className="rounded-md bg-amber-900 px-2.5 py-0.5 text-[11px] font-bold text-white hover:bg-amber-950"
          >
            Manage Maintenance
          </Link>
        </div>
      )}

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
