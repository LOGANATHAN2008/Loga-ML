import { Clock, Mail, MessageCircle, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from '../ui/BrandLogo';

export default function MaintenanceScreen({ maintenance = {}, site = {}, embedded = false }) {
  const brand = site?.brand || 'Loga ML';
  const owner = site?.owner || 'Loganathan M';
  const email = site?.contact?.email || 'support@loganathanm.in';
  const waRaw = String(site?.contact?.whatsapp || '917010123479').replace(/\D/g, '');
  const waHref = `https://wa.me/${waRaw.length === 10 ? `91${waRaw}` : waRaw}?text=${encodeURIComponent(
    `Hi ${owner}, I noticed ${brand} is under maintenance and wanted to get in touch.`
  )}`;

  const title = maintenance?.title?.trim() || `${brand} Under Maintenance`;
  const message =
    maintenance?.message?.trim() ||
    'We are performing scheduled maintenance to improve your experience and will be back online shortly.';
  const eta = maintenance?.eta?.trim() || '';
  const showContact = maintenance?.showContact !== false;

  return (
    <div
      className={
        embedded
          ? 'rounded-2xl border border-amber-200 bg-gradient-to-br from-slate-50 via-blue-50/40 to-amber-50/30 p-6 text-center'
          : 'flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/40 to-amber-50/30 px-4 py-12 text-center'
      }
    >
      <div className="w-full max-w-lg rounded-3xl border border-blue-200 bg-white p-7 sm:p-10 shadow-xl space-y-5">
        <div className="flex justify-center">
          <BrandLogo size="md" />
        </div>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600 shadow-sm">
          <Wrench size={30} className="animate-pulse" />
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
          <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
          <span>Scheduled Maintenance</span>
        </div>

        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900">{title}</h1>

        <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-line">{message}</p>

        {eta && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-800">
            <Clock size={14} className="text-blue-600" />
            <span>Expected Back Online: {eta}</span>
          </div>
        )}

        {showContact && (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-btn bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <MessageCircle size={15} />
              <span>WhatsApp Support</span>
            </a>
            <a
              href={`mailto:${email}`}
              className="btn-gold-outline min-h-[42px] px-4 text-xs gap-2"
            >
              <Mail size={15} />
              <span>{email}</span>
            </a>
          </div>
        )}

        {!embedded && (
          <div className="border-t border-slate-100 pt-4">
            <Link
              to="/login?redirect=/admin?tab=settings_maintenance"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Admin Sign In →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
