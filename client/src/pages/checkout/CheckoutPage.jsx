import { Clock, CreditCard, MessageCircle, ShieldCheck, Tag, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';
import FileUploader from '../../components/ui/FileUploader';
import { getWhatsAppUrl, SITE } from '../../config/site';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { ADDITIONAL_SERVICES } from '../../data/siteContent';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  createOrder,
  fetchPackageBySlug,
  validateCoupon,
  verifyPayment,
} from '../../services/api';
import { formatINR } from '../../utils/format';
import { getEffectivePackagePrice } from '../../utils/offers';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const { slug } = useParams();
  const { firebaseUser, profile, getToken } = useAuth();
  const offers = useSettings('offers');
  const navigate = useNavigate();

  const [pkg, setPkg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [requirementFiles, setRequirementFiles] = useState([]);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  usePageMeta({
    title: pkg ? `Checkout — ${pkg.name}` : 'Checkout',
    description: 'Secure Razorpay package checkout for Loga ML.',
    canonicalPath: `/checkout/${slug}`,
    robots: 'noindex,nofollow',
  });

  const [reqForm, setReqForm] = useState({
    businessName: profile?.company || '',
    pagesNeeded: '',
    contentReady: true,
    colorPreferences: '',
    referenceUrls: '',
    notes: '',
  });

  useEffect(() => {
    let active = true;
    fetchPackageBySlug(slug)
      .then((res) => {
        if (active) setPkg(res.data);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Package not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const toggleAddon = (addonId) => {
    setSelectedAddons((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
    setAppliedCoupon(null);
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const token = await getToken();
      const res = await validateCoupon(
        { code: couponInput.trim(), packageSlug: slug, addons: selectedAddons },
        token
      );
      setAppliedCoupon(res.data);
      toast.success(`Coupon ${res.data.code} applied!`);
    } catch (err) {
      setAppliedCoupon(null);
      toast.error(err.message || 'Invalid coupon.');
    }
  };

  const isOnlinePaymentReady = Boolean(import.meta.env.VITE_RAZORPAY_KEY_ID);

  const handlePay = async (e) => {
    e.preventDefault();
    if (!consentAccepted) {
      toast.error('Please accept the Terms of Service, Privacy Policy, and Refund Policy.');
      return;
    }
    if (!isOnlinePaymentReady) {
      toast('Online payment is Coming Soon! Use WhatsApp or Book Free Call below.', {
        icon: '⏳',
      });
      return;
    }

    if (!reqForm.businessName.trim() || !reqForm.pagesNeeded.trim()) {
      toast.error('Please enter your business name and pages needed.');
      return;
    }

    setSubmitting(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        throw new Error('Failed to load Razorpay Checkout SDK.');
      }

      const token = await getToken();
      const orderRes = await createOrder(
        {
          packageSlug: slug,
          couponCode: appliedCoupon?.code || '',
          addons: selectedAddons,
          requirements: reqForm,
          requirementFiles,
          consentAccepted: true,
          termsVersion: SITE.legal.termsVersion,
          privacyVersion: SITE.legal.privacyVersion,
        },
        token
      );

      const { keyId, razorpayOrderId, amountPaise, orderCode, packageName } = orderRes.data;

      const rzp = new window.Razorpay({
        key: keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: amountPaise,
        currency: 'INR',
        name: SITE.brand,
        description: `${packageName} Website Package (${orderCode})`,
        order_id: razorpayOrderId,
        prefill: {
          name: profile?.name || firebaseUser?.displayName || '',
          email: firebaseUser?.email || '',
          contact: profile?.phone || '',
        },
        theme: { color: '#2563EB' },
        handler: async (response) => {
          try {
            const freshToken = await getToken();
            const verifyRes = await verifyPayment(
              {
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              },
              freshToken
            );
            toast.success('Payment verified! Project workspace created.');
            navigate(`/dashboard/projects/${verifyRes.data.projectId}`);
          } catch (verifyErr) {
            toast.error(verifyErr.message || 'Payment verification failed.');
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
      });

      rzp.open();
    } catch (err) {
      toast.error(err.message || 'Unable to start checkout.');
      setSubmitting(false);
    }
  };

  if (loading || !pkg) {
    return (
      <section className="section-luxury container-luxury max-w-4xl">
        <div className="rounded-card border border-blue-200 bg-white p-10 animate-pulse h-72" />
      </section>
    );
  }

  const activeAddons = ADDITIONAL_SERVICES.filter((a) => selectedAddons.includes(a.id));
  const addonsTotalPaise = activeAddons.reduce((sum, a) => sum + a.pricePaise, 0);
  const pkgPricing = getEffectivePackagePrice(pkg, offers);
  const subtotalPaise = pkgPricing.effectivePaise + addonsTotalPaise;
  const discountPaise = appliedCoupon?.discountPaise || 0;
  const totalPaise = appliedCoupon?.totalPaise ?? subtotalPaise;
  const whatsappOrderText = [
    `Hi ${SITE.owner}, I want to order from ${SITE.brand}:`,
    `Package: ${pkg.name}${pkg.subtitle ? ` – ${pkg.subtitle}` : ''} (${formatINR(pkg.pricePaise)})`,
    activeAddons.length > 0
      ? `Add-ons: ${activeAddons.map((a) => `${a.name} (${a.priceLabel})`).join(', ')}`
      : '',
    appliedCoupon ? `Coupon: ${appliedCoupon.code}` : '',
    `Total Estimate: ${formatINR(totalPaise)}`,
    reqForm.businessName.trim() ? `Business: ${reqForm.businessName.trim()}` : '',
    reqForm.pagesNeeded.trim() ? `Pages: ${reqForm.pagesNeeded.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const inputClass =
    'min-h-[46px] w-full rounded-btn border border-blue-200 bg-slate-50 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none';

  return (
    <section className="section-luxury">
      <div className="container-luxury max-w-5xl">
        <h1 className="font-heading text-3xl font-bold text-slate-900 mb-2">
          Checkout: {pkg.name} Package
        </h1>
        <p className="text-sm text-slate-600 mb-8">
          Share your project requirements and complete payment safely in INR via Razorpay.
        </p>

        <form onSubmit={handlePay} className="grid gap-8 lg:grid-cols-3 items-start">
          {/* Requirements Form */}
          <div className="lg:col-span-2 rounded-card border border-blue-200 bg-white p-6 sm:p-8 shadow-card space-y-5">
            <h2 className="font-heading text-xl font-semibold text-slate-900">Project Requirements</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="chk-biz" className="block text-sm font-medium text-slate-900 mb-1.5">
                  Business / Brand Name <span className="text-blue-600">*</span>
                </label>
                <input
                  id="chk-biz"
                  type="text"
                  required
                  value={reqForm.businessName}
                  onChange={(e) => setReqForm({ ...reqForm, businessName: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="chk-pages" className="block text-sm font-medium text-slate-900 mb-1.5">
                  Pages Needed <span className="text-blue-600">*</span>
                </label>
                <input
                  id="chk-pages"
                  type="text"
                  required
                  placeholder="e.g. Home, About, Services, Pricing, Contact"
                  value={reqForm.pagesNeeded}
                  onChange={(e) => setReqForm({ ...reqForm, pagesNeeded: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="chk-colors" className="block text-sm font-medium text-slate-900 mb-1.5">
                  Color Preferences
                </label>
                <input
                  id="chk-colors"
                  type="text"
                  placeholder="e.g. White & Royal Blue"
                  value={reqForm.colorPreferences}
                  onChange={(e) => setReqForm({ ...reqForm, colorPreferences: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="chk-ready" className="block text-sm font-medium text-slate-900 mb-1.5">
                  Is Website Content Ready?
                </label>
                <select
                  id="chk-ready"
                  value={reqForm.contentReady ? 'yes' : 'no'}
                  onChange={(e) =>
                    setReqForm({ ...reqForm, contentReady: e.target.value === 'yes' })
                  }
                  className={inputClass}
                >
                  <option value="yes">Yes, text &amp; logo are ready</option>
                  <option value="no">No, I need help organizing content</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="chk-ref" className="block text-sm font-medium text-slate-900 mb-1.5">
                Reference URLs
              </label>
              <input
                id="chk-ref"
                type="text"
                placeholder="https://example.com"
                value={reqForm.referenceUrls}
                onChange={(e) => setReqForm({ ...reqForm, referenceUrls: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="chk-notes" className="block text-sm font-medium text-slate-900 mb-1.5">
                Additional Notes
              </label>
              <textarea
                id="chk-notes"
                rows={3}
                value={reqForm.notes}
                onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 p-4 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <p className="text-sm font-medium text-slate-900 mb-2">
                Optional Additional Services
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {ADDITIONAL_SERVICES.map((addon) => {
                  const checked = selectedAddons.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-btn border px-3.5 py-2.5 text-xs transition-colors ${
                        checked
                          ? 'border-blue-600 bg-blue-50 text-slate-900'
                          : 'border-blue-200 bg-slate-50 text-slate-700 hover:border-blue-400'
                      }`}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAddon(addon.id)}
                          className="h-4 w-4 rounded border-blue-300 text-blue-600"
                        />
                        <span>{addon.name}</span>
                      </span>
                      <span className="font-heading font-bold text-blue-700">{addon.priceLabel}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-slate-900 mb-2">
                Optional Requirement Brief / Brand Assets (Private Cloudinary Upload)
              </p>
              <FileUploader
                purpose="order_requirement"
                targetId={slug}
                label="Upload PDF, ZIP, DOCX, or Image (max 50 MB)"
                onUploaded={(fileData) => setRequirementFiles((prev) => [...prev, fileData])}
              />
              {requirementFiles.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {requirementFiles.map((f, idx) => (
                    <li
                      key={f.publicId}
                      className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-2 text-xs"
                    >
                      <span className="truncate text-slate-900">{f.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setRequirementFiles((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove file"
                        className="text-red-600 hover:underline ml-2"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Summary & Payment */}
          <aside className="rounded-card border border-blue-200 bg-white p-6 shadow-gold-glow space-y-5">
            <h2 className="font-heading text-lg font-bold text-slate-900">Order Summary</h2>

            <div className="flex gap-2">
              <label htmlFor="coupon-input" className="sr-only">
                Coupon code
              </label>
              <input
                id="coupon-input"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="WELCOME10 or FLAT500"
                className="min-h-[44px] flex-1 rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900 uppercase focus:border-blue-600 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="btn-gold-outline min-h-[44px] px-3.5 text-xs gap-1"
              >
                <Tag size={14} />
                <span>Apply</span>
              </button>
            </div>

            <div className="space-y-2.5 border-t border-blue-100 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">{pkg.name} Package</span>
                <span className="font-medium text-slate-900">{formatINR(pkg.pricePaise)}</span>
              </div>
              {activeAddons.map((addon) => (
                <div key={addon.id} className="flex justify-between text-xs">
                  <span className="text-slate-600">+ {addon.name}</span>
                  <span className="font-medium text-slate-900">{addon.priceLabel}</span>
                </div>
              ))}
              {discountPaise > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount ({appliedCoupon.code})</span>
                  <span>- {formatINR(discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-blue-100 pt-3 font-heading text-lg font-bold">
                <span className="text-slate-900">Total Payable</span>
                <span className="text-blue-700">{formatINR(totalPaise)}</span>
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/40 p-3 text-xs leading-relaxed text-slate-600">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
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
                </a>
                ,{' '}
                <a
                  href="/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-blue-600 underline hover:text-blue-700"
                >
                  Privacy Policy
                </a>
                , and{' '}
                <a
                  href="/refund-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-blue-600 underline hover:text-blue-700"
                >
                  Refund &amp; Cancellation Policy
                </a>
                .
              </span>
            </label>

            {isOnlinePaymentReady ? (
              <button
                type="submit"
                disabled={submitting || !consentAccepted}
                className="btn-gold min-h-[48px] w-full gap-2 disabled:opacity-50"
              >
                <CreditCard size={18} />
                <span>{submitting ? 'Opening Razorpay...' : `Pay ${formatINR(totalPaise)}`}</span>
              </button>
            ) : (
              <div className="space-y-3">
                <button
                  type="submit"
                  disabled={!consentAccepted}
                  className="btn-gold min-h-[48px] w-full gap-2 opacity-90 disabled:opacity-50"
                >
                  <Clock size={18} aria-hidden="true" />
                  <span>Pay {formatINR(totalPaise)} — Coming Soon</span>
                </button>

                <div className="rounded-xl border border-blue-200 bg-blue-50/80 p-3 text-center text-xs text-blue-800">
                  Online payment is <strong>Coming Soon</strong>. Confirm your package directly via
                  WhatsApp or schedule a free call:
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={getWhatsAppUrl(whatsappOrderText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-btn border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <MessageCircle size={15} aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                  <Link
                    to="/book"
                    className="btn-gold-outline min-h-[42px] px-3 py-2 text-xs text-center"
                  >
                    Book Free Call
                  </Link>
                </div>
              </div>
            )}

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck size={14} className="text-blue-600" />
              <span>
                {isOnlinePaymentReady
                  ? 'Secured by Razorpay • Instant Invoice PDF'
                  : 'Razorpay Gateway Coming Soon • Instant Invoice PDF'}
              </span>
            </p>
          </aside>
        </form>
      </div>
    </section>
  );
}
