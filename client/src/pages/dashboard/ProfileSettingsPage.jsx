import { collection, doc, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { Copy, Download, KeyRound, Share2, Shield, SlidersHorizontal, Smartphone, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import FileUploader from '../../components/ui/FileUploader';
import UserAvatar from '../../components/ui/UserAvatar';
import { db } from '../../config/firebase';
import { SITE } from '../../config/site';
import { useAuth } from '../../context/AuthContext';
import { useConsent } from '../../context/ConsentContext';
import { useCollection } from '../../hooks/useFirestore';
import { usePwaInstall } from '../../hooks/usePwaInstall';
import { deleteMyAccount, exportMyData } from '../../services/api';

export default function ProfileSettingsPage() {
  const { firebaseUser, profile, changePassword, getToken, logout } = useAuth();
  const { openSettings } = useConsent();
  const { isInstalled, isIos, triggerInstall } = usePwaInstall();
  const navigate = useNavigate();
  const uid = firebaseUser?.uid;

  const { items: referrals } = useCollection(
    () => (uid ? query(collection(db, 'referrals'), where('referrerId', '==', uid)) : null),
    [uid]
  );

  const [form, setForm] = useState({
    name: '',
    phone: '',
    company: '',
    websiteOrInstagram: '',
  });
  const [newPassword, setNewPassword] = useState('');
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

  const referralLink = profile?.referralCode
    ? `${window.location.origin}/register?ref=${profile.referralCode}`
    : '';

  const inputClass =
    'min-h-[46px] w-full rounded-btn border border-blue-200 bg-slate-50 px-4 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none';

  return (
    <DashboardLayout title="Profile & Referrals">
      <div className="grid gap-6 lg:grid-cols-3 items-start">
        <div className="space-y-6">
          <div className="card-luxury p-6 text-center space-y-4">
            <UserAvatar
              profile={profile}
              firebaseUser={firebaseUser}
              size={96}
              textClassName="text-2xl"
              className="mx-auto h-24 w-24 border-2 border-blue-600"
            />
            <div>
              <p className="font-heading text-base font-bold text-slate-900">
                {profile?.name || firebaseUser?.displayName || 'Client Account'}
              </p>
              <p className="text-xs text-slate-500">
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

          <div className="card-luxury p-6 space-y-3">
            <h2 className="font-heading text-base font-bold text-slate-900 flex items-center gap-2">
              <Share2 size={18} className="text-blue-600" />
              <span>Your Referral Code</span>
            </h2>
            <div className="flex items-center justify-between rounded-btn border border-blue-200 bg-blue-50/70 px-4 py-3">
              <span className="font-heading text-base font-bold text-blue-700">
                {profile?.referralCode || '...'}
              </span>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(referralLink || profile?.referralCode || '');
                  toast.success('Referral link copied!');
                }}
                aria-label="Copy referral link"
                className="text-blue-600 hover:text-blue-800"
              >
                <Copy size={16} />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Total Referrals: <strong className="text-slate-900">{referrals.length}</strong> (Rewarded:{' '}
              <strong className="text-emerald-700">
                {referrals.filter((r) => r.rewardStatus === 'rewarded').length}
              </strong>
              )
            </p>
          </div>

          {!isInstalled && (
            <div className="card-luxury p-6 space-y-3">
              <h2 className="font-heading text-base font-bold text-slate-900 flex items-center gap-2">
                <Smartphone size={18} className="text-blue-600" />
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

        <div className="lg:col-span-2 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-card border border-blue-200 bg-white p-6 shadow-card space-y-4"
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
            className="rounded-card border border-blue-200 bg-white p-6 shadow-card space-y-4"
          >
            <h2 className="font-heading text-lg font-bold text-slate-900 flex items-center gap-2">
              <KeyRound size={18} className="text-blue-600" />
              <span>Change Password</span>
            </h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 chars)"
                className={`${inputClass} flex-1`}
              />
              <button type="submit" className="btn-gold-outline min-h-[46px]">
                Update Password
              </button>
            </div>
          </form>

          <section
            id="privacy-controls"
            className="rounded-card border border-blue-200 bg-white p-6 shadow-card space-y-4"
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
