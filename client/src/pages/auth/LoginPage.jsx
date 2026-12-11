import { ArrowLeft, Eye, EyeOff, Fingerprint, Lock, Mail, Tag, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import DesktopAuthSplitLayout from '../../components/auth/DesktopAuthSplitLayout';
import MobileAuthIllustration, {
  GoogleLogoIcon,
} from '../../components/auth/MobileAuthIllustration';
import { getDashboardPathForRole } from '../../components/auth/ProtectedRoute';
import { useAuth } from '../../context/AuthContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import { getPendingReferralCode } from '../../utils/referral';

export default function LoginPage() {
  usePageMeta({
    title: 'Client Login',
    description: 'Sign in to access your Loga ML client dashboard.',
    canonicalPath: '/login',
    robots: 'noindex,nofollow',
  });
  const { firebaseUser, role: currentRole, loginWithEmail, loginWithGoogle, resetPassword } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirectParam = searchParams.get('redirect');
  const initialMobileView = searchParams.get('view') === 'form' ? 'form' : 'welcome';

  const [mobileView, setMobileView] = useState(initialMobileView);

  useEffect(() => {
    setMobileView(searchParams.get('view') === 'form' ? 'form' : 'welcome');
  }, [searchParams]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotMode, setForgotMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [referralCode, setReferralCode] = useState(
    () => searchParams.get('ref') || getPendingReferralCode() || ''
  );
  const [showReferralInput, setShowReferralInput] = useState(() =>
    Boolean(searchParams.get('ref') || getPendingReferralCode())
  );

  const registerHref = (() => {
    const params = new URLSearchParams();
    if (redirectParam) params.set('redirect', redirectParam);
    if (referralCode.trim()) params.set('ref', referralCode.trim().toUpperCase());
    const qs = params.toString();
    return qs ? `/register?${qs}` : '/register';
  })();

  const navigateAfterLogin = (role) => {
    if (redirectParam && redirectParam.startsWith('/')) {
      navigate(redirectParam, { replace: true });
    } else {
      navigate(getDashboardPathForRole(role), { replace: true });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (forgotMode) {
        await resetPassword(email.trim());
        toast.success('Password reset link sent! Check your inbox.');
        setForgotMode(false);
      } else {
        const { role } = await loginWithEmail(email.trim(), password, rememberMe, {
          referralCode: referralCode.trim(),
        });
        toast.success('Welcome back!');
        navigateAfterLogin(role);
      }
    } catch (err) {
      toast.error(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setSubmitting(true);
    try {
      const res = await loginWithGoogle({
        referralCode: referralCode.trim(),
      });
      if (res?.redirected) return;
      toast.success('Signed in with Google!');
      navigateAfterLogin(res?.role);
    } catch (err) {
      toast.error(err.message || 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* MOBILE-ONLY VIEW (< 768px) — White & Blue app screens */}
      <div className="md:hidden">
        {mobileView === 'welcome' ? (
          <div className="min-h-screen bg-[#2563EB] text-white flex flex-col justify-between px-7 py-8">
            <div className="flex items-center justify-between">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-100 hover:text-white"
              >
                <ArrowLeft size={16} />
                <span>Home</span>
              </Link>
            </div>

            <div className="my-auto flex flex-col items-center py-6">
              <MobileAuthIllustration className="w-64 h-56" blobBg="#FFFFFF" />
            </div>

            <div className="pb-2 text-center">
              <h1 className="font-heading text-[26px] font-bold tracking-tight text-white">
                Build Awesome Apps
              </h1>
              <p className="mx-auto mt-2 max-w-[260px] text-sm leading-snug text-blue-100">
                Let&apos;s put your creativity on the development highway.
              </p>

              <div className="mt-8 grid grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => setMobileView('form')}
                  className="min-h-[48px] rounded-[8px] border-[1.5px] border-white bg-transparent font-heading text-xs font-bold uppercase tracking-wider text-white"
                >
                  LOGIN
                </button>
                <Link
                  to={registerHref}
                  className="flex min-h-[48px] items-center justify-center rounded-[8px] bg-white font-heading text-xs font-bold uppercase tracking-wider text-[#1D4ED8] shadow-sm"
                >
                  SIGNUP
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="min-h-screen bg-white text-[#0F172A] flex flex-col justify-center px-6 py-8">
            <div className="mb-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setMobileView('welcome');
                }}
                aria-label="Back to welcome screen"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-blue-50"
              >
                <ArrowLeft size={20} />
              </button>
              <Link to="/" className="text-xs font-medium text-blue-600">
                Home
              </Link>
            </div>

            <MobileAuthIllustration className="w-36 h-32 -ml-3" blobBg="#EFF6FF" />

            <h1 className="mt-1 font-heading text-[28px] font-bold tracking-tight text-[#0F172A]">
              {forgotMode ? 'Reset Password,' : 'Welcome Back,'}
            </h1>
            <p className="mt-1 mb-4 text-sm text-slate-600">
              {forgotMode
                ? 'Enter your email to receive a password reset link.'
                : 'Make it work, make it right, make it fast.'}
            </p>
            {firebaseUser && !forgotMode && (
              <div className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                <span className="truncate">Signed in as {firebaseUser.email}</span>
                <Link
                  to={getDashboardPathForRole(currentRole)}
                  className="shrink-0 font-bold text-emerald-700 underline"
                >
                  Open Dashboard →
                </Link>
              </div>
            )}
            {redirectParam === '/book' && !forgotMode && (
              <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-medium text-blue-800">
                Sign in or create an account to save your consultation booking to your client account.
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="relative">
                <label htmlFor="m-login-email" className="sr-only">
                  E-Mail
                </label>
                <User
                  size={18}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600"
                  aria-hidden="true"
                />
                <input
                  id="m-login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-Mail"
                  className="h-12 w-full rounded-[8px] border border-blue-200 bg-slate-50/70 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </div>

              {!forgotMode && (
                <div className="relative">
                  <label htmlFor="m-login-password" className="sr-only">
                    Password
                  </label>
                  <Fingerprint
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600"
                    aria-hidden="true"
                  />
                  <input
                    id="m-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="h-12 w-full rounded-[8px] border border-blue-200 bg-slate-50/70 pl-11 pr-11 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-slate-500"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              )}

              {!forgotMode && (
                <div className="space-y-2">
                  {showReferralInput ? (
                    <div className="relative">
                      <label htmlFor="m-login-ref" className="sr-only">
                        Referral Code (Optional)
                      </label>
                      <Tag
                        size={17}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600"
                        aria-hidden="true"
                      />
                      <input
                        id="m-login-ref"
                        type="text"
                        value={referralCode}
                        onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                        placeholder="Referral Code (Optional)"
                        className="h-11 w-full rounded-[8px] border border-blue-200 bg-slate-50/70 pl-11 pr-4 text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-500 focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setShowReferralInput((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-600"
                    >
                      <Tag size={13} className="text-blue-600" />
                      <span>{showReferralInput ? 'Hide referral code' : 'Have a referral code?'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setForgotMode(true)}
                      className="text-xs font-semibold text-blue-600"
                    >
                      Forget Password?
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] w-full rounded-[8px] bg-[#2563EB] font-heading text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {submitting ? 'PLEASE WAIT...' : forgotMode ? 'SEND RESET LINK' : 'LOGIN'}
              </button>
            </form>

            {forgotMode ? (
              <button
                type="button"
                onClick={() => setForgotMode(false)}
                className="mt-4 w-full text-center text-xs font-semibold text-blue-600"
              >
                Back to Login
              </button>
            ) : (
              <>
                <div className="my-5 flex items-center gap-3 text-xs font-medium text-slate-400">
                  <div className="h-px flex-1 bg-blue-100" />
                  <span>OR</span>
                  <div className="h-px flex-1 bg-blue-100" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={submitting}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[8px] border border-blue-200 bg-white text-sm font-medium text-slate-800 active:bg-blue-50"
                >
                  <GoogleLogoIcon size={18} />
                  <span>Sign-In with Google</span>
                </button>

                <p className="mt-6 text-center text-xs text-slate-600">
                  Don&apos;t have an Account?{' '}
                  <Link to={registerHref} className="font-semibold text-blue-600">
                    Signup
                  </Link>
                </p>
              </>
            )}
          </div>
        )}
      </div>

      {/* DESKTOP / LAPTOP / PC VIEW (>= 768px) — Split White & Blue Card */}
      <DesktopAuthSplitLayout>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-slate-900">
          {forgotMode ? 'Reset your Password' : 'Log in to your Account'}
        </h1>
        <p className="mt-1.5 text-xs text-slate-500">
          {forgotMode
            ? 'Enter your email address and we will send a password reset link.'
            : 'Welcome back! Select method to log in:'}
        </p>

        {firebaseUser && !forgotMode && (
          <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
            <span className="truncate">Already signed in as {firebaseUser.email}</span>
            <Link
              to={getDashboardPathForRole(currentRole)}
              className="shrink-0 font-bold text-emerald-700 hover:underline"
            >
              Open Dashboard →
            </Link>
          </div>
        )}

        {redirectParam === '/book' && !forgotMode && (
          <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-medium text-blue-800">
            Sign in to your client account to confirm and save your consultation booking.
          </div>
        )}

        {!forgotMode && (
          <>
            <button
              type="button"
              onClick={handleGoogle}
              disabled={submitting}
              className="mt-6 flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 transition-colors hover:border-blue-400 hover:bg-blue-50/40 disabled:opacity-60"
            >
              <GoogleLogoIcon size={17} />
              <span>Continue with Google</span>
            </button>

            <div className="my-5 flex items-center gap-3 text-[11px] font-medium text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              <span>or continue with email</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className={forgotMode ? 'mt-6 space-y-4' : 'space-y-3.5'}>
          <div className="relative">
            <label htmlFor="login-email" className="sr-only">
              Email Address
            </label>
            <Mail
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="h-11 w-full rounded-lg border border-slate-200 bg-slate-100/75 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          {!forgotMode && (
            <div className="relative">
              <label htmlFor="login-password" className="sr-only">
                Password
              </label>
              <Lock
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-100/75 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:text-blue-600"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          )}

          {!forgotMode && (
            <div className="space-y-2.5">
              {showReferralInput && (
                <div className="relative">
                  <label htmlFor="login-ref" className="sr-only">
                    Referral Code (Optional)
                  </label>
                  <Tag
                    size={15}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="login-ref"
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="Referral Code (Optional)"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-slate-100/75 pl-10 pr-4 text-xs uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div className="flex items-center justify-between pt-0.5 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600 select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-[#0B57D0]"
                  />
                  <span>Remember me</span>
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowReferralInput((prev) => !prev)}
                    className="font-medium text-slate-600 hover:text-[#0B57D0]"
                  >
                    {showReferralInput ? 'Hide code' : 'Referral code?'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForgotMode(true)}
                    className="font-semibold text-[#0B57D0] hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-lg bg-[#0B57D0] font-heading text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0948B3] disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : forgotMode
                ? 'Send Reset Link'
                : 'Log In'}
          </button>
        </form>

        {forgotMode ? (
          <button
            type="button"
            onClick={() => setForgotMode(false)}
            className="mt-5 w-full text-center text-xs font-semibold text-[#0B57D0] hover:underline"
          >
            Back to Log In
          </button>
        ) : (
          <p className="mt-6 text-center text-xs text-slate-500">
            Don&apos;t have an account?{' '}
            <Link to={registerHref} className="font-semibold text-[#0B57D0] hover:underline">
              Create an account
            </Link>
          </p>
        )}
      </DesktopAuthSplitLayout>
    </>
  );
}
