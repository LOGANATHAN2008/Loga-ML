import { MailWarning } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function getDashboardPathForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'developer') return '/developer';
  return '/dashboard';
}

export default function ProtectedRoute({ roles = [], requireVerified = false, children }) {
  const { firebaseUser, role, emailVerified, loading, resendVerification } = useAuth();
  const location = useLocation();
  const [sending, setSending] = useState(false);

  if (loading) {
    return (
      <div className="section-luxury container-luxury max-w-4xl">
        <div className="rounded-card border border-blue-200 bg-white p-10 text-center animate-pulse">
          <div className="mx-auto h-6 w-48 rounded bg-blue-50 mb-3" />
          <div className="mx-auto h-4 w-72 rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  if (roles.length > 0 && !roles.includes(role)) {
    return <Navigate to={getDashboardPathForRole(role)} replace />;
  }

  const handleResend = async () => {
    setSending(true);
    try {
      await resendVerification();
      toast.success('Verification email sent! Check your inbox.');
    } catch (err) {
      toast.error(err.message || 'Unable to send verification email.');
    } finally {
      setSending(false);
    }
  };

  if (requireVerified && !emailVerified) {
    return (
      <section className="section-luxury container-luxury max-w-2xl">
        <div className="rounded-card border border-blue-200 bg-white p-8 text-center shadow-gold-glow">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <MailWarning size={28} />
          </div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">Verify Your Email Address</h1>
          <p className="mt-2 text-sm text-slate-600">
            Please verify <strong>{firebaseUser.email}</strong> before completing checkout and
            payments. Refresh this page after clicking the verification link.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleResend}
              disabled={sending}
              className="btn-gold min-h-[44px]"
            >
              {sending ? 'Sending...' : 'Resend Verification Email'}
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-gold-outline min-h-[44px]"
            >
              I Have Verified
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      {!emailVerified && (
        <div className="border-b border-blue-200 bg-blue-50 px-4 py-2.5 text-center text-xs text-slate-800">
          <span>Your email address is not verified yet. </span>
          <button
            type="button"
            onClick={handleResend}
            disabled={sending}
            className="font-semibold text-blue-700 underline hover:text-blue-800 ml-1"
          >
            {sending ? 'Sending...' : 'Resend verification'}
          </button>
        </div>
      )}
      {children}
    </>
  );
}
