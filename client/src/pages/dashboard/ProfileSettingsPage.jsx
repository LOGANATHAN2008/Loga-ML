import { collection, doc, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import {
  Check,
  Copy,
  Download,
  KeyRound,
  Link2,
  MessageCircle,
  Share2,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import FileUploader from '../../components/ui/FileUploader';
import UserAvatar from '../../components/ui/UserAvatar';
import { db } from '../../config/firebase';
import { SITE } from '../../config/site';
import { useAuth } from '../../context/AuthContext';
import { useConsent } from '../../context/ConsentContext';
import { useSettings } from '../../context/SettingsContext';
import { useCollection } from '../../hooks/useFirestore';
import { usePwaInstall } from '../../hooks/usePwaInstall';
import { deleteMyAccount, exportMyData } from '../../services/api';
import { formatIST } from '../../utils/format';

export default function ProfileSettingsPage() {
  const { firebaseUser, profile, changePassword, getToken, logout, applyReferralCode } = useAuth();
  const siteSettings = useSettings('site');
  const brand = siteSettings?.brand || SITE.brand;
  const { openSettings } = useConsent();
  const { isInstalled, isIos, triggerInstall } = usePwaInstall();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const uid = firebaseUser?.uid;

  useEffect(() => {
    if (!hash) return undefined;
    const id = hash.slice(1);
    const timer = window.setTimeout(() => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [hash]);

  const { items: rawReferrals } = useCollection(
    () => (uid ? query(collection(db, 'referrals'), where('referrerId', '==', uid)) : null),
    [uid]
  );
  const referrals = [...rawReferrals].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );
  const rewardedCount = referrals.filter((r) => r.rewardStatus === 'rewarded').length;
  const pendingCount = referrals.length - rewardedCount;

  const [form, setForm] = useState({
    name: '',
    phone: '',
    company: '',
    websiteOrInstagram: '',
  });
  const [newPassword, setNewPassword] = useState('');
  const [friendRefCode, setFriendRefCode] = useState('');
  const [applyingRef, setApplyingRef] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (profile || firebaseUser) {
      setForm({
        name: profile?.name || firebaseUser?.displayName || '',
        phone: profile?.phone || '',
        company: profile?.company || '',
        websiteOrInstagram: profile?.websiteOrInstagram || '',
      });
    }
  }, [profile, firebaseUser]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', uid), {
        name: form.name.trim(),
        phone: form.phone.trim(),
        company: form.company.trim(),
        websiteOrInstagram: form.websiteOrInstagram.trim(),
        updatedAt: serverTimestamp(),
      });
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    try {
      await changePassword(newPassword);
      setNewPassword('');
      toast.success('Password updated!');
    } catch (err) {
      toast.error(err.message || 'Please re-login before changing your password.');
    }
  };

  const handleExportData = async () => {
    setExportingData(true);
    try {
      const token = await getToken();
      const res = await exportMyData(token);
      const payload = res?.data ?? res;
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `loga-ml-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success('Your data export downloaded.');
    } catch (err) {
      toast.error(err.message || 'Unable to export account data.');
    } finally {
      setExportingData(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (deleteConfirmText.trim() !== 'DELETE') {
      toast.error('Please type DELETE in capitals to confirm.');
      return;
    }
    setDeletingAccount(true);
    try {
      const token = await getToken();
      await deleteMyAccount('DELETE', token);
      await logout().catch(() => {});
      toast.success('Your account and personal data have been deleted.');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Could not delete account. Please contact support.');
    } finally {
      setDeletingAccount(false);
    }
  };

  const origin =
    typeof window !== 'undefined' ? window.location.origin : SITE.siteUrl || 'https://book.loganathanm.in';
  const referralCode = profile?.referralCode || '';
  const referralLink = referralCode ? `${origin}/register?ref=${referralCode}` : '';
  const referralShareMessage = referralCode
    ? `Hey! Build a premium custom website with ${brand} (starting at ₹599 with free Google Meet consultation & live 5-stage tracking).\n\nJoin with my referral code *${referralCode}*:\n${referralLink}`
    : '';
  const whatsappShareHref = referralShareMessage
    ? `https://wa.me/?text=${encodeURIComponent(referralShareMessage)}`
    : '#';

  const handleCopyCode = async () => {
    if (!referralCode) return;
    await navigator.clipboard.writeText(referralCode);
    setCopiedCode(true);
    toast.success('Referral code copied!');
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyLink = async () => {
    if (!referralLink) return;
    await navigator.clipboard.writeText(referralLink);
    setCopiedLink(true);
    toast.success('Referral invite link copied!');
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleNativeShare = async () => {
    if (!referralLink) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Join ${brand} with my referral code ${referralCode}`,
          text: `Build your custom website with ${brand}! Join with my referral code ${referralCode}:`,
          url: referralLink,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    await handleCopyLink();
  };

  const handleApplyFriendCode = async (e) => {
    e.preventDefault();
    const cleaned = friendRefCode.trim().toUpperCase();
    if (!cleaned) return;
    setApplyingRef(true);
    try {
      await applyReferralCode(cleaned);
      setFriendRefCode('');
      toast.success('Referral code applied! Thank you for joining through a friend.');
    } catch (err) {
      toast.error(err.message || 'Unable to apply referral code.');
    } finally {
      setApplyingRef(false);
    }
  };

  const inputClass =
    'min-h-[46px] w-full rounded-btn border border-blue-200 bg-slate-50 px-4 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none';

  return (
    <DashboardLayout title="Profile & Referrals">
      <div className="grid w-full min-w-0 grid-cols-1 gap-6 lg:grid-cols-3 items-start">
        <div className="w-full min-w-0 space-y-6">
          <div className="card-luxury w-full min-w-0 overflow-hidden p-5 sm:p-6 text-center space-y-4">
            <UserAvatar
              profile={profile}
              firebaseUser={firebaseUser}
              size={96}
              textClassName="text-2xl"
              className="mx-auto h-24 w-24 border-2 border-blue-600"
            />
            <div className="min-w-0">
              <p className="font-heading text-base font-bold text-slate-900 truncate">
                {profile?.name || firebaseUser?.displayName || 'Client Account'}
              </p>
              <p className="text-xs text-slate-500 break-all">
                {profile?.email || firebaseUser?.email || ''}
              </p>
            </div>

            <FileUploader
              purpose="avatar"
              targetId={uid || ''}
              accept="image/jpeg,image/png,image/webp"
              label="Upload New Avatar"
              helperText="JPG, PNG, or WEBP up to 5 MB"
            />
          </div>

          <div
            id="referral-section"
            className="card-luxury w-full min-w-0 overflow-hidden p-4 sm:p-6 space-y-4 scroll-mt-24"
          >
            <div className="flex min-w-0 items-center justify-between gap-2">
              <h2 className="min-w-0 font-heading text-base font-bold text-slate-900 flex items-center gap-2">
                <Share2 size={18} className="shrink-0 text-blue-600" />
                <span className="truncate">Your Referral Code</span>
              </h2>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                <Users size={12} />
                <span>{referrals.length}</span>
              </span>
            </div>

            {/* Code Box */}
            <div className="flex w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3 sm:px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Referral Code
                </p>
                <p className="truncate font-heading text-base font-bold text-blue-700 tracking-wide">
                  {referralCode || '...'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                disabled={!referralCode}
                aria-label="Copy referral code"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
              >
                {copiedCode ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                <span>{copiedCode ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* Invite Link Box */}
            {referralLink && (
              <div className="flex w-full min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-slate-600">
                  {referralLink}
                </span>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
                >
                  {copiedLink ? <Check size={12} className="text-emerald-600" /> : <Link2 size={12} />}
                  <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                </button>
              </div>
            )}

            {/* Share Buttons */}
            <div className="grid w-full min-w-0 grid-cols-2 gap-2">
              <a
                href={whatsappShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-[40px] w-full min-w-0 items-center justify-center gap-1.5 rounded-btn bg-emerald-600 px-3 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 ${
                  !referralCode ? 'pointer-events-none opacity-50' : ''
                }`}
              >
                <MessageCircle size={15} className="shrink-0" />
                <span className="truncate">WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={handleNativeShare}
                disabled={!referralCode}
                className="btn-gold min-h-[40px] w-full min-w-0 px-3 text-xs gap-1.5 disabled:opacity-50"
              >
                <Share2 size={15} className="shrink-0" />
                <span className="truncate">Share</span>
              </button>
            </div>

            {/* Stats Row */}
            <div className="grid w-full min-w-0 grid-cols-3 gap-2 text-center">
              <div className="min-w-0 rounded-xl border border-blue-100 bg-slate-50 px-1.5 py-2.5 sm:p-2.5">
                <p className="truncate text-[10px] font-medium text-slate-500">Total</p>
                <p className="mt-0.5 font-heading text-base font-bold text-slate-900">
                  {referrals.length}
                </p>
              </div>
              <div className="min-w-0 rounded-xl border border-amber-100 bg-amber-50/60 px-1.5 py-2.5 sm:p-2.5">
                <p className="truncate text-[10px] font-medium text-amber-700">Pending</p>
                <p className="mt-0.5 font-heading text-base font-bold text-amber-800">
                  {pendingCount}
                </p>
              </div>
              <div className="min-w-0 rounded-xl border border-emerald-100 bg-emerald-50/70 px-1.5 py-2.5 sm:p-2.5">
                <p className="truncate text-[10px] font-medium text-emerald-700">Rewarded</p>
                <p className="mt-0.5 font-heading text-base font-bold text-emerald-700">
                  {rewardedCount}
                </p>
              </div>
            </div>

            {/* Referred Friends History */}
            {referrals.length > 0 && (
              <div className="space-y-1.5 border-t border-blue-100 pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Referred Friends
                </p>
                <div className="max-h-40 space-y-1.5 overflow-y-auto pr-0.5">
                  {referrals.map((ref) => {
                    const label =
                      ref.referredName ||
                      (ref.referredEmail ? `${ref.referredEmail.split('@')[0]}` : 'Friend');
                    const isRewarded = ref.rewardStatus === 'rewarded';
                    return (
                      <div
                        key={ref.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-800">{label}</p>
                          <p className="text-[10px] text-slate-400">
                            {ref.createdAt ? formatIST(ref.createdAt, { timeStyle: undefined }) : 'Joined'}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${
                            isRewarded
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ref.rewardStatus || 'pending'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Apply a Friend's Code (only if not already referred) */}
            {profile && !profile.referredBy && (
              <form
                onSubmit={handleApplyFriendCode}
                className="space-y-2 border-t border-blue-100 pt-3"
              >
                <label
                  htmlFor="apply-friend-ref"
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600"
                >
                  <Tag size={12} className="text-blue-600" />
                  <span>Have a friend&apos;s referral code?</span>
                </label>
                <div className="flex w-full min-w-0 gap-2">
                  <input
                    id="apply-friend-ref"
                    type="text"
                    value={friendRefCode}
                    onChange={(e) => setFriendRefCode(e.target.value.toUpperCase())}
                    placeholder="Enter code (e.g. LML...)"
                    className="min-h-[38px] min-w-0 flex-1 rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs uppercase text-slate-900 placeholder:normal-case focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={applyingRef || !friendRefCode.trim()}
                    className="btn-gold-outline min-h-[38px] shrink-0 px-3 text-xs disabled:opacity-50"
                  >
                    {applyingRef ? 'Applying...' : 'Apply'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {!isInstalled && (
            <div className="card-luxury w-full min-w-0 overflow-hidden p-5 sm:p-6 space-y-3">
              <h2 className="font-heading text-base font-bold text-slate-900 flex items-center gap-2">
                <Smartphone size={18} className="shrink-0 text-blue-600" />
                <span>Mobile &amp; Desktop App</span>
              </h2>
              <p className="text-xs leading-relaxed text-slate-600">
                Install {SITE.brand} on your home screen for instant booking alerts and live project
                tracking.
                {isIos ? ' On iPhone, tap below for Add to Home Screen steps (required for push).' : ''}
              </p>
              <button
                type="button"
                onClick={triggerInstall}
                className="btn-gold-outline w-full min-h-[42px] gap-2 text-xs"
              >
                <Smartphone size={15} />
                <span>Install app</span>
              </button>
            </div>
          )}
        </div>

        <div className="w-full min-w-0 lg:col-span-2 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="w-full min-w-0 overflow-hidden rounded-card border border-blue-200 bg-white p-5 sm:p-6 shadow-card space-y-4"
          >
            <h2 className="font-heading text-lg font-bold text-slate-900">Personal Details</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="block text-sm font-medium text-slate-900 mb-1">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="prof-phone" className="block text-sm font-medium text-slate-900 mb-1">
                  Phone / WhatsApp
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-company" className="block text-sm font-medium text-slate-900 mb-1">
                  Company Name
                </label>
                <input
                  id="prof-company"
                  type="text"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="prof-web" className="block text-sm font-medium text-slate-900 mb-1">
                  Website / Instagram
                </label>
                <input
                  id="prof-web"
                  type="text"
                  value={form.websiteOrInstagram}
                  onChange={(e) => setForm({ ...form, websiteOrInstagram: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <button type="submit" disabled={saving} className="btn-gold min-h-[44px]">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          <form
            onSubmit={handlePasswordChange}
            className="w-full min-w-0 overflow-hidden rounded-card border border-blue-200 bg-white p-5 sm:p-6 shadow-card space-y-4"
          >
            <h2 className="font-heading text-lg font-bold text-slate-900 flex items-center gap-2">
              <KeyRound size={18} className="shrink-0 text-blue-600" />
              <span>Change Password</span>
            </h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 chars)"
                className={`${inputClass} min-w-0 flex-1`}
              />
              <button type="submit" className="btn-gold-outline min-h-[46px] shrink-0">
                Update Password
              </button>
            </div>
          </form>

          <section
            id="privacy-controls"
            className="w-full min-w-0 overflow-hidden rounded-card border border-blue-200 bg-white p-5 sm:p-6 shadow-card space-y-4 scroll-mt-24"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-heading text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Shield size={18} className="text-blue-600" />
                  <span>Privacy &amp; Data Controls</span>
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Exercise your rights under {SITE.brand}&apos;s{' '}
                  <Link
                    to="/privacy-policy"
                    className="font-semibold text-blue-600 underline hover:text-blue-700"
                  >
                    Privacy Policy
                  </Link>{' '}
                  and the DPDP Act, 2023. Policy accepted:{' '}
                  <span className="font-medium text-slate-800">
                    Terms v{profile?.legal?.termsVersion || '—'} · Privacy v
                    {profile?.legal?.privacyVersion || '—'}
                  </span>
                  .
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={handleExportData}
                disabled={exportingData}
                className="btn-gold-outline min-h-[44px] gap-2 text-xs"
              >
                <Download size={15} />
                <span>{exportingData ? 'Preparing JSON...' : 'Download my data'}</span>
              </button>

              <button
                type="button"
                onClick={openSettings}
                className="btn-gold-outline min-h-[44px] gap-2 text-xs"
              >
                <SlidersHorizontal size={15} />
                <span>Cookie preferences</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmText('');
                  setDeleteModalOpen(true);
                }}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-btn border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
              >
                <Trash2 size={15} />
                <span>Delete my account</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {deleteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
        >
          <form
            onSubmit={handleDeleteAccount}
            className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-heading text-xs font-semibold uppercase tracking-[0.15em] text-red-600">
                  Permanent Action
                </p>
                <h2
                  id="delete-account-title"
                  className="font-heading text-lg font-bold text-slate-900"
                >
                  Delete your account?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-xl border border-red-100 bg-red-50/70 p-3.5 text-xs leading-relaxed text-red-900">
              This permanently removes your login credentials, profile, uploaded requirement files,
              consultations, and notifications. Minimal tax/invoice records required under Indian
              accounting laws are anonymized and retained.
            </div>

            <div>
              <label
                htmlFor="confirm-delete-input"
                className="mb-1 block text-xs font-medium text-slate-800"
              >
                Type <strong>DELETE</strong> to confirm
              </label>
              <input
                id="confirm-delete-input"
                type="text"
                required
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
                className={inputClass}
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                disabled={deletingAccount}
                className="btn-gold-outline min-h-[40px] px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deletingAccount || deleteConfirmText.trim() !== 'DELETE'}
                className="inline-flex min-h-[40px] items-center justify-center rounded-btn bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deletingAccount ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
