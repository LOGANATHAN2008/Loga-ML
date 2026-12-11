import { CheckCircle2, Globe, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import { fetchAdminIntegrationsStatus, rebuildAdminSitemap } from '../../../services/api';

function StatusRow({ label, configured, detail = '' }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-blue-100 bg-slate-50/70 px-4 py-3 text-xs">
      <div>
        <p className="font-semibold text-slate-900">{label}</p>
        {detail && <p className="text-[11px] text-slate-500 mt-0.5">{detail}</p>}
      </div>
      {configured ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <CheckCircle2 size={13} />
          <span>Configured</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700">
          <XCircle size={13} />
          <span>Missing</span>
        </span>
      )}
    </div>
  );
}

export default function AdminIntegrationsPanel() {
  const { getToken } = useAuth();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rebuilding, setRebuilding] = useState(false);

  useEffect(() => {
    let active = true;
    getToken()
      .then((token) => fetchAdminIntegrationsStatus(token))
      .then((res) => {
        if (active) setStatus(res.data);
      })
      .catch((err) => toast.error(err.message || 'Unable to load integrations status.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getToken]);

  const handleRebuild = async () => {
    setRebuilding(true);
    try {
      const token = await getToken();
      const res = await rebuildAdminSitemap(token);
      if (res.data?.triggered) {
        toast.success('Vercel sitemap rebuild triggered!');
      } else {
        toast(res.data?.reason || 'Configure VERCEL_DEPLOY_HOOK_URL on server.', { icon: 'ℹ️' });
      }
    } catch (err) {
      toast.error(err.message || 'Rebuild failed.');
    } finally {
      setRebuilding(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-card border border-blue-200 bg-white animate-pulse" />;
  }

  return (
    <div className="space-y-5">
      <div className="rounded-card border border-blue-200 bg-white p-6 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Server Integrations Status (Owner Only)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              All API secrets stay strictly in server environment variables — never stored in Firestore.
            </p>
          </div>
          <button
            type="button"
            disabled={rebuilding}
            onClick={handleRebuild}
            className="btn-gold-outline min-h-[38px] px-3.5 text-xs gap-1.5"
          >
            <Globe size={14} />
            <span>{rebuilding ? 'Rebuilding...' : 'Rebuild Sitemap'}</span>
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <StatusRow
            label="Razorpay Checkout API"
            configured={status?.razorpay?.configured}
            detail={status?.razorpay?.keyIdPrefix ? `Key: ${status.razorpay.keyIdPrefix}` : ''}
          />
          <StatusRow
            label="Razorpay Webhook Signature"
            configured={status?.razorpay?.webhookConfigured}
          />
          <StatusRow
            label="Cloudinary Signed Media"
            configured={status?.cloudinary?.configured}
            detail={status?.cloudinary?.cloudName ? `Cloud: ${status.cloudinary.cloudName} (logaml/)` : ''}
          />
          <StatusRow label="Google Calendar / Meet OAuth" configured={status?.googleCalendar?.configured} />
          <StatusRow label="SMTP Mail Delivery" configured={status?.email?.smtpConfigured} />
          <StatusRow label="Resend REST API" configured={status?.email?.resendConfigured} />
          <StatusRow label="EmailJS Server REST" configured={status?.email?.emailjsConfigured} />
          <StatusRow label="Vercel Deploy Hook (Sitemap)" configured={status?.deployHook?.configured} />
        </div>
      </div>

      {!status?.googleCalendar?.configured && (
        <div className="rounded-card border border-amber-200 bg-amber-50/70 p-6 shadow-card space-y-2.5 text-xs text-slate-700">
          <h3 className="font-heading text-sm font-bold text-amber-950">
            How to Enable Auto Google Meet + Auto Google Calendar Invites
          </h3>
          <ol className="list-decimal pl-5 space-y-1.5 leading-relaxed">
            <li>
              In Google Cloud Console, enable <strong>Google Calendar API</strong> and add{' '}
              <code>https://developers.google.com/oauthplayground</code> as an Authorized Redirect URI on your Web OAuth Client ID (and add your Gmail under OAuth Consent Screen Test Users).
            </li>
            <li>
              Open <strong>Google OAuth Playground</strong>, click Settings (gear icon) → check <em>Use your own OAuth credentials</em> → enter your Client ID &amp; Secret.
            </li>
            <li>
              Authorize scope <code>https://www.googleapis.com/auth/calendar.events</code> → Exchange for tokens → copy <strong>Refresh Token</strong>.
            </li>
            <li>
              Set <code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>, and <code>GOOGLE_REFRESH_TOKEN</code> in Vercel Environment Variables and redeploy.
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}
