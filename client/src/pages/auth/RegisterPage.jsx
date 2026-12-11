import { ArrowLeft, Eye, EyeOff, Fingerprint, Lock, Mail, Phone, Tag, User } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import DesktopAuthSplitLayout from '../../components/auth/DesktopAuthSplitLayout';
import MobileAuthIllustration, {
  GoogleLogoIcon,
} from '../../components/auth/MobileAuthIllustration';
import { SITE } from '../../config/site';
import { useAuth } from '../../context/AuthContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import { getPendingReferralCode } from '../../utils/referral';

export default function RegisterPage() {
  usePageMeta({
    title: 'Create Account',
    description: 'Register a free Loga ML client account.',
    canonicalPath: '/register',
    robots: 'noindex,nofollow',
  });
  const { registerWithEmail, loginWithGoogle } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const redirectParam = searchParams.get('redirect');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    referralCode: searchParams.get('ref') || getPendingReferralCode() || '',
    acceptedTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loginHref = redirectParam
    ? `/login?view=form&redirect=${encodeURIComponent(redirectParam)}`
    : '/login?view=form';

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.acceptedTerms) {
      toast.error('Please accept the Terms of Service and Privacy Policy.');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        referralCode: form.referralCode.trim(),
        termsVersion: SITE.legal.termsVersion,
        privacyVersion: SITE.legal.privacyVersion,
      });
      toast.success('Account created! Please check your email to verify.');
      navigate(redirectParam?.startsWith('/') ? redirectParam : '/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    if (!form.acceptedTerms) {
      toast.error('Please accept the Terms of Service and Privacy Policy first.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithGoogle({
        termsVersion: SITE.legal.termsVersion,
        privacyVersion: SITE.legal.privacyVersion,
        referralCode: form.referralCode.trim(),
      });
      toast.success('Account connected with Google!');
      navigate(redirectParam?.startsWith('/') ? redirectParam : '/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Google sign-up failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* MOBILE-ONLY VIEW (< 768px) — White & Blue */}
      <div className="md:hidden min-h-screen bg-white text-[#0F172A] flex flex-col justify-center px-6 py-7">
        <div className="mb-1 flex items-center justify-between">
          <Link
            to="/login"
            aria-label="Back to welcome"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-700 hover:bg-blue-50"
          >
            <ArrowLeft size={20} />
          </Link>
          <Link to="/" className="text-xs font-medium text-blue-600">
            Home
          </Link>
        </div>

        <MobileAuthIllustration className="w-32 h-28 -ml-3" blobBg="#EFF6FF" />

        <h1 className="font-heading text-[26px] font-bold tracking-tight text-[#0F172A]">
          Get On Board!
        </h1>
        <p className="mt-1 mb-4 text-sm text-slate-600">
          Create your profile to start your journey with us.
        </p>
        {redirectParam === '/book' && (
          <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-medium text-blue-800">
            Create your client account to save and confirm your consultation booking.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <label htmlFor="m-reg-name" className="sr-only">
              Full Name
            </label>
            <User
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600"
              aria-hidden="true"
            />
            <input
              id="m-reg-name"
              name="name"
              type="text"
              required
              value={form.name}
              onChange={handleChange}
              placeholder="Full Name"
              className="h-12 w-full rounded-[8px] border border-blue-200 bg-slate-50/70 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="relative">
            <label htmlFor="m-reg-email" className="sr-only">
              E-Mail
            </label>
            <Mail
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600"
              aria-hidden="true"
            />
            <input
              id="m-reg-email"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="E-Mail"
              className="h-12 w-full rounded-[8px] border border-blue-200 bg-slate-50/70 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="relative">
            <label htmlFor="m-reg-phone" className="sr-only">
              Phone Number
            </label>
            <Phone
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600"
              aria-hidden="true"
            />
            <input
              id="m-reg-phone"
              name="phone"
              type="tel"
              required
              value={form.phone}
              onChange={handleChange}
              placeholder="Phone No"
              className="h-12 w-full rounded-[8px] border border-blue-200 bg-slate-50/70 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="relative">
            <label htmlFor="m-reg-password" className="sr-only">
              Password
            </label>
            <Fingerprint
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600"
              aria-hidden="true"
            />
            <input
              id="m-reg-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              required
              value={form.password}
              onChange={handleChange}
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

          <div className="relative">
            <label htmlFor="m-reg-confirm" className="sr-only">
              Confirm Password
            </label>
            <Fingerprint
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600"
              aria-hidden="true"
            />
            <input
              id="m-reg-confirm"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              required
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Confirm Password"
              className="h-12 w-full rounded-[8px] border border-blue-200 bg-slate-50/70 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="relative">
            <label htmlFor="m-reg-ref" className="sr-only">
              Referral Code
            </label>
            <Tag
              size={18}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600"
              aria-hidden="true"
            />
            <input
              id="m-reg-ref"
              name="referralCode"
              type="text"
              value={form.referralCode}
              onChange={handleChange}
              placeholder="Referral Code (Optional)"
              className="h-12 w-full rounded-[8px] border border-blue-200 bg-slate-50/70 pl-11 pr-4 text-sm uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-500 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-[8px] border border-blue-100 bg-blue-50/40 p-3 text-xs leading-relaxed text-slate-600">
            <input
              id="m-reg-terms"
              name="acceptedTerms"
              type="checkbox"
              checked={form.acceptedTerms}
              onChange={handleChange}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500"
            />
            <span>
              I agree to {SITE.brand}&apos;s{' '}
              <a
                href="/terms-of-service"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-blue-600 underline hover:text-blue-700"
              >
                Terms of Service
              </a>{' '}
              and{' '}
              <a
                href="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-blue-600 underline hover:text-blue-700"
              >
                Privacy Policy
              </a>
              .
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting || !form.acceptedTerms}
            className="min-h-[48px] w-full rounded-[8px] bg-[#2563EB] font-heading text-xs font-bold uppercase tracking-wider text-white shadow-sm hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {submitting ? 'CREATING...' : 'SIGNUP'}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs font-medium text-slate-400">
          <div className="h-px flex-1 bg-blue-100" />
          <span>OR</span>
          <div className="h-px flex-1 bg-blue-100" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={submitting}
          className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[8px] border border-blue-200 bg-white text-sm font-medium text-slate-800"
        >
          <GoogleLogoIcon size={18} />
          <span>Sign-In with Google</span>
        </button>

        <p className="mt-5 text-center text-xs text-slate-600">
          Already have an Account?{' '}
          <Link to={loginHref} className="font-semibold text-blue-600">
            Login
          </Link>
        </p>
      </div>

      {/* DESKTOP / LAPTOP / PC VIEW (>= 768px) — Split White & Blue Card */}
      <DesktopAuthSplitLayout>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-slate-900">
          Create your Account
        </h1>
        <p className="mt-1.5 text-xs text-slate-500">
          Start a project, book consultations, and track milestones live.
        </p>

        {redirectParam === '/book' && (
          <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-medium text-blue-800">
            Create your client account to complete and save your consultation booking.
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogle}
          disabled={submitting}
          className="mt-5 flex h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 transition-colors hover:border-blue-400 hover:bg-blue-50/40 disabled:opacity-60"
        >
          <GoogleLogoIcon size={17} />
          <span>Continue with Google</span>
        </button>

        <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>or register with email</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="relative">
              <label htmlFor="reg-name" className="sr-only">
                Full Name
              </label>
              <User
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="reg-name"
                name="name"
                type="text"
                required
                value={form.name}
                onChange={handleChange}
                placeholder="Full Name"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-100/75 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="relative">
              <label htmlFor="reg-phone" className="sr-only">
                Phone / WhatsApp
              </label>
              <Phone
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="reg-phone"
                name="phone"
                type="tel"
                required
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-100/75 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="relative">
            <label htmlFor="reg-email" className="sr-only">
              Email Address
            </label>
            <Mail
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="reg-email"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="Email"
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-100/75 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="relative">
              <label htmlFor="reg-password" className="sr-only">
                Password
              </label>
              <Lock
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="reg-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                value={form.password}
                onChange={handleChange}
                placeholder="Password"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-100/75 pl-9 pr-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:text-blue-600"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>

            <div className="relative">
              <label htmlFor="reg-confirm" className="sr-only">
                Confirm Password
              </label>
              <Lock
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="reg-confirm"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                required
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-100/75 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="relative">
            <label htmlFor="reg-ref" className="sr-only">
              Referral Code (Optional)
            </label>
            <Tag
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="reg-ref"
              name="referralCode"
              type="text"
              value={form.referralCode}
              onChange={handleChange}
              placeholder="Referral Code (Optional)"
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-100/75 pl-9 pr-3 text-xs uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/75 p-2.5 text-[11px] leading-relaxed text-slate-600">
            <input
              id="reg-terms"
              name="acceptedTerms"
              type="checkbox"
              checked={form.acceptedTerms}
              onChange={handleChange}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-[#0B57D0] focus:ring-2 focus:ring-[#0B57D0]"
            />
            <span>
              I accept {SITE.brand}&apos;s{' '}
              <a
                href="/terms-of-service"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0B57D0] underline hover:text-[#0948B3]"
              >
                Terms of Service
              </a>
              ,{' '}
              <a
                href="/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0B57D0] underline hover:text-[#0948B3]"
              >
                Privacy Policy
              </a>
              , and{' '}
              <a
                href="/refund-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0B57D0] underline hover:text-[#0948B3]"
              >
                Refund Policy
              </a>
              .
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting || !form.acceptedTerms}
            className="h-11 w-full rounded-lg bg-[#0B57D0] font-heading text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0948B3] disabled:opacity-50"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link to={loginHref} className="font-semibold text-[#0B57D0] hover:underline">
            Log In
          </Link>
        </p>
      </DesktopAuthSplitLayout>
    </>
  );
}
