import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { DEFAULT_PACKAGES } from '../../../data/catalogDefaults';
import { db } from '../../../config/firebase';
import { useAuth } from '../../../context/AuthContext';
import { useActiveFestival, useSettings } from '../../../context/SettingsContext';
import { FESTIVAL_PRESETS } from '../../../data/festivalPresets';
import {
  AD_CAMPAIGNS,
  AD_FORMATS,
  buildAdCopyAndHashtags,
  renderAdToCanvas,
} from '../../../utils/adCanvasRenderer';
import { formatIST } from '../../../utils/format';
import { getEffectivePackagePrice } from '../../../utils/offers';
import ColorPicker from '../ui/ColorPicker';
import ImageUploader from '../ui/ImageUploader';

export default function AdminAdGeneratorPanel({ packages = [], coupons = [], canManage = true }) {
  const { firebaseUser } = useAuth();
  const site = useSettings('site');
  const offers = useSettings('offers');
  const activeFestival = useActiveFestival();

  const [livePackages, setLivePackages] = useState([]);
  const effectivePackages =
    packages.length > 0 ? packages : livePackages.length > 0 ? livePackages : DEFAULT_PACKAGES;

  const [formatId, setFormatId] = useState('ig-story');
  const [campaignId, setCampaignId] = useState(activeFestival ? 'festival' : 'package');
  const [festivalId, setFestivalId] = useState(activeFestival?.id || '');
  const [packageSlug, setPackageSlug] = useState(effectivePackages[1]?.slug || effectivePackages[0]?.slug || 'standard');
  const [language, setLanguage] = useState('en');
  const [variation, setVariation] = useState(0);

  const selectedFestival = useMemo(() => {
    if (!festivalId) return null;
    if (activeFestival?.id === festivalId) return activeFestival;
    return FESTIVAL_PRESETS.find((f) => f.id === festivalId) || null;
  }, [festivalId, activeFestival]);

  const selectedPkg = useMemo(
    () => effectivePackages.find((p) => (p.slug || p.id) === packageSlug) || effectivePackages[0],
    [effectivePackages, packageSlug]
  );

  const pkgPricing = useMemo(
    () => getEffectivePackagePrice(selectedPkg, offers),
    [selectedPkg, offers]
  );

  const activeCoupon = useMemo(() => {
    const firstActive = coupons.find((c) => c.isActive !== false);
    if (firstActive) return firstActive.id;
    return offers?.festivalOffer?.couponCode || 'WELCOME10';
  }, [coupons, offers]);

  const [form, setForm] = useState({
    headline: 'Launch Your High-Converting Business Website',
    subheadline: 'Custom UI, Free Consultation Call, Live 5-Stage Tracking & Razorpay Ready.',
    badgeText: 'LIMITED OFFER',
    priceText: '₹599',
    originalPriceText: '',
    discountText: 'Save with Promo Code',
    couponCode: 'WELCOME10',
    ctaText: 'Book Free Call →',
    qrUrl: 'https://book.loganathanm.in/packages',
    showQr: true,
    primaryColor: '#2563EB',
    secondaryColor: '#0F172A',
    textColor: '#FFFFFF',
    customBgUrl: '',
  });

  const [rendering, setRendering] = useState(false);
  const [savingHistory, setSavingHistory] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [historyItems, setHistoryItems] = useState([]);
  const canvasRef = useRef(null);

  // Sync template defaults when campaign / festival / package / language switches
  const applySmartDefaults = (nextLang = language, nextFest = selectedFestival, nextPkg = selectedPkg, nextCamp = campaignId) => {
    const calc = getEffectivePackagePrice(nextPkg, offers);
    const hasOffer = calc.hasDiscount && calc.finalPrice < calc.originalPrice;
    const priceStr = `₹${Number(calc.finalPrice || 599).toLocaleString('en-IN')}`;
    const origStr = hasOffer ? `₹${Number(calc.originalPrice).toLocaleString('en-IN')}` : '';

    const primaryCol = nextFest?.colors?.primary || '#2563EB';
    const secondaryCol = nextFest?.darkMode ? nextFest.colors?.bg || '#0F172A' : '#0F172A';

    if (nextLang === 'ta') {
      setForm((prev) => ({
        ...prev,
        headline:
          nextCamp === 'festival' && nextFest
            ? `${nextFest.emoji} ${nextFest.name} சிறப்பு இணையதள சலுகை!`
            : nextCamp === 'consultation'
              ? 'உங்கள் தொழிலுக்கான பிரீமியம் இணையதளம் — இலவச ஆலோசனை!'
              : `${nextPkg?.name || 'Business'} இணையதளம் இப்போது மலிவு விலையில்!`,
        subheadline:
          'நவீன வடிவமைப்பு, வேகமான டெலிவரி, Razorpay வசதி & 5-நிலை நேரடி கண்காணிப்பு.',
        badgeText: nextFest ? `${nextFest.name} Offer` : 'SPECIAL OFFER',
        priceText: priceStr,
        originalPriceText: origStr,
        discountText: hasOffer ? calc.badgeText || 'Festival Discount' : 'Fast Delivery',
        couponCode: activeCoupon,
        ctaText: 'இப்போதே முன்பதிவு செய்க →',
        primaryColor: primaryCol,
        secondaryColor: secondaryCol,
      }));
      return;
    }

    setForm((prev) => ({
      ...prev,
      headline:
        nextCamp === 'festival' && nextFest
          ? `${nextFest.greetingTitle || nextFest.name} Special Website Offer`
          : nextCamp === 'consultation'
            ? 'Book Your Free 30-Min Website Strategy Call'
            : `Launch Your ${nextPkg?.name || 'Business'} Website`,
      subheadline:
        nextFest?.greetingSubtitle ||
        'Custom responsive UI, SEO setup, Razorpay payments, and live 5-stage project tracking.',
      badgeText: nextFest ? `${nextFest.name} Special` : 'FIXED INR PRICING',
      priceText: priceStr,
      originalPriceText: origStr,
      discountText: hasOffer ? calc.badgeText || 'Special Offer Applied' : `Delivery: ${nextPkg?.deliveryDays || 5} Days`,
      couponCode: activeCoupon,
      ctaText: nextCamp === 'consultation' ? 'Book Free Call →' : 'Order Website Now →',
      primaryColor: primaryCol,
      secondaryColor: secondaryCol,
    }));
  };

  useEffect(() => {
    const q = query(collection(db, 'advertisements'), orderBy('createdAt', 'desc'), limit(24));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setHistoryItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      () => {}
    );
    const unsubPkgs = onSnapshot(
      query(collection(db, 'packages'), orderBy('sortOrder', 'asc')),
      (snap) => {
        if (!snap.empty) {
          setLivePackages(snap.docs.map((d) => ({ id: d.id, slug: d.id, ...d.data() })));
        }
      },
      () => {}
    );
    return () => {
      unsub();
      unsubPkgs();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setRendering(true);
    renderAdToCanvas(canvasRef.current, {
      formatId,
      variation,
      language,
      brandName: site?.brand || 'Loga ML',
      tagline: 'book.loganathanm.in',
      festivalEmoji: selectedFestival?.emoji || '',
      packageLabel: `${selectedPkg?.name || 'Website'} Package`,
      ...form,
    })
      .catch(() => {})
      .finally(() => {
        if (active) setRendering(false);
      });
    return () => {
      active = false;
    };
  }, [formatId, variation, language, site?.brand, selectedFestival?.emoji, selectedPkg?.name, form]);

  const copyPack = useMemo(
    () =>
      buildAdCopyAndHashtags({
        brand: site?.brand || 'Loga ML',
        owner: site?.owner || 'Loganathan M',
        language,
        festival: selectedFestival,
        pkg: { ...selectedPkg, priceInr: pkgPricing.finalPrice },
        discountLabel: form.discountText,
        couponCode: form.couponCode,
        siteUrl: site?.siteUrl || 'https://book.loganathanm.in',
      }),
    [site, language, selectedFestival, selectedPkg, pkgPricing.finalPrice, form.discountText, form.couponCode]
  );

  const handleDownload = (mime = 'image/png') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ext = mime === 'image/jpeg' ? 'jpg' : 'png';
    const dataUrl = canvas.toDataURL(mime, 0.92);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `LogaML-Ad-${formatId}-${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success(`Downloaded ${ext.toUpperCase()} creative!`);
  };

  const handleCopyText = async (text, key, msg) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(msg);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      toast.error('Unable to copy text.');
    }
  };

  const handleSaveHistory = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSavingHistory(true);
    try {
      // Compact preview thumbnail for instant Firestore Ad History storage
      const thumbCanvas = document.createElement('canvas');
      const maxThumbW = 420;
      const ratio = canvas.height / canvas.width;
      thumbCanvas.width = maxThumbW;
      thumbCanvas.height = Math.round(maxThumbW * ratio);
      const tctx = thumbCanvas.getContext('2d');
      tctx.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
      const previewDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);

      await addDoc(collection(db, 'advertisements'), {
        title: form.headline.slice(0, 80),
        formatId,
        campaignId,
        festivalId: selectedFestival?.id || '',
        language,
        caption: copyPack.fullPost,
        previewDataUrl,
        config: { ...form, formatId, campaignId, festivalId, packageSlug, language, variation },
        createdBy: firebaseUser?.uid || '',
        createdAt: serverTimestamp(),
      });
      toast.success('Creative saved to Ad History!');
    } catch (err) {
      toast.error(err.message || 'Could not save creative history.');
    } finally {
      setSavingHistory(false);
    }
  };

  const handleShareCreative = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      const file = new File([blob], `LogaML-${formatId}.png`, { type: 'image/png' });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: form.headline,
          text: copyPack.fullPost,
        });
        return;
      }
    } catch {
      // Fall through cleanly to downloadable-image guidance
    }

    handleDownload('image/png');
    await navigator.clipboard.writeText(copyPack.fullPost).catch(() => {});
    toast.success(
      'Image downloaded & caption copied! Open Instagram Stories to upload directly.',
      { duration: 5000 }
    );
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  };

  const selectedFmt = AD_FORMATS.find((f) => f.id === formatId) || AD_FORMATS[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-blue-200 bg-white p-5 shadow-card">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
            <Sparkles size={11} /> Zero API Cost Studio
          </div>
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Advertisement &amp; Social Poster Generator
          </h2>
          <p className="text-xs text-slate-500">
            Design Story, Post, WhatsApp Status, and LinkedIn graphics offline in Canvas with live packages, festivals, Tamil/English copy, and QR codes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setVariation((v) => (v + 1) % 3)}
            className="btn-gold-outline text-xs gap-1.5"
          >
            <RefreshCw size={14} /> Regenerate Style ({variation + 1}/3)
          </button>
          <button
            type="button"
            onClick={handleSaveHistory}
            disabled={savingHistory}
            className="btn-gold text-xs gap-1.5"
          >
            <BookmarkPlus size={14} /> {savingHistory ? 'Saving...' : 'Save Ad History'}
          </button>
        </div>
      </div>

      {/* Main Split: Controls + Live High-DPI Canvas */}
      <div className="grid gap-6 xl:grid-cols-[1.05fr,0.95fr]">
        {/* Controls */}
        <div className="space-y-4 rounded-card border border-blue-200 bg-white p-5 shadow-card">
          {/* Format Buttons */}
          <div>
            <p className="text-xs font-bold text-slate-800 mb-2">1. Select Platform Size</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AD_FORMATS.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setFormatId(fmt.id)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs transition-all ${
                    formatId === fmt.id
                      ? 'border-blue-600 bg-blue-50 text-blue-900 font-semibold'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50/40'
                  }`}
                >
                  <span className="block truncate">{fmt.label}</span>
                  <span className="text-[10px] text-slate-500">
                    {fmt.width}×{fmt.height} ({fmt.ratio})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Campaign / Festival / Package / Language */}
          <div className="grid gap-3 sm:grid-cols-2 border-t border-blue-100 pt-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Campaign Type</label>
              <select
                value={campaignId}
                onChange={(e) => {
                  const val = e.target.value;
                  setCampaignId(val);
                  applySmartDefaults(language, selectedFestival, selectedPkg, val);
                }}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2"
              >
                {AD_CAMPAIGNS.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Language (English / தமிழ்)</label>
              <select
                value={language}
                onChange={(e) => {
                  const nextL = e.target.value;
                  setLanguage(nextL);
                  applySmartDefaults(nextL, selectedFestival, selectedPkg, campaignId);
                }}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2 font-semibold"
              >
                <option value="en">English</option>
                <option value="ta">தமிழ் (Tamil)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Festival Theme Accent</label>
              <select
                value={festivalId}
                onChange={(e) => {
                  const nextFId = e.target.value;
                  setFestivalId(nextFId);
                  const found = FESTIVAL_PRESETS.find((f) => f.id === nextFId) || null;
                  applySmartDefaults(language, found, selectedPkg, campaignId);
                }}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2"
              >
                <option value="">None (Brand Navy &amp; Blue)</option>
                {FESTIVAL_PRESETS.map((f) => (
                  <option key={f.id} value={f.id}>{f.emoji} {f.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Package Price Source</label>
              <select
                value={packageSlug}
                onChange={(e) => {
                  const nextSlug = e.target.value;
                  setPackageSlug(nextSlug);
                  const found = effectivePackages.find((p) => (p.slug || p.id) === nextSlug) || selectedPkg;
                  applySmartDefaults(language, selectedFestival, found, campaignId);
                }}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2"
              >
                {effectivePackages.map((p) => (
                  <option key={p.slug || p.id} value={p.slug || p.id}>
                    {p.name} (₹{Number(p.priceInr || 0).toLocaleString('en-IN')})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Copy Inputs */}
          <div className="grid gap-3 sm:grid-cols-2 border-t border-blue-100 pt-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Headline</label>
              <input
                type="text"
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2 text-slate-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Subheadline / Offer Details</label>
              <textarea
                rows={2}
                value={form.subheadline}
                onChange={(e) => setForm({ ...form, subheadline: e.target.value })}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 p-2.5 text-slate-900"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Display Price</label>
              <input
                type="text"
                value={form.priceText}
                onChange={(e) => setForm({ ...form, priceText: e.target.value })}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Original Price (Strike-through)</label>
              <input
                type="text"
                placeholder="Optional e.g. ₹1,999"
                value={form.originalPriceText}
                onChange={(e) => setForm({ ...form, originalPriceText: e.target.value })}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Discount / Promo Tag</label>
              <input
                type="text"
                value={form.discountText}
                onChange={(e) => setForm({ ...form, discountText: e.target.value })}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Coupon Code</label>
              <input
                type="text"
                value={form.couponCode}
                onChange={(e) => setForm({ ...form, couponCode: e.target.value.toUpperCase() })}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2 font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Top Badge Text</label>
              <input
                type="text"
                value={form.badgeText}
                onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Button CTA Label</label>
              <input
                type="text"
                value={form.ctaText}
                onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2"
              />
            </div>
          </div>

          {/* Colors & Custom Image */}
          <div className="grid gap-3 sm:grid-cols-3 border-t border-blue-100 pt-4">
            <ColorPicker
              label="Primary Accent"
              value={form.primaryColor}
              onChange={(v) => setForm({ ...form, primaryColor: v })}
            />
            <ColorPicker
              label="Background Base"
              value={form.secondaryColor}
              onChange={(v) => setForm({ ...form, secondaryColor: v })}
            />
            <ColorPicker
              label="Text Color"
              value={form.textColor}
              onChange={(v) => setForm({ ...form, textColor: v })}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 border-t border-blue-100 pt-4 text-xs">
            <ImageUploader
              label="Optional Background Photo / Artwork"
              value={form.customBgUrl}
              onChange={(url) => setForm({ ...form, customBgUrl: url })}
              targetId="ad-generator"
              hint="Blends subtly behind gradient"
            />
            <div className="space-y-2 rounded-xl border border-blue-200 bg-slate-50/60 p-3.5">
              <label className="flex items-center justify-between font-semibold text-slate-800 cursor-pointer">
                <span>Include Scannable QR Code</span>
                <input
                  type="checkbox"
                  checked={form.showQr !== false}
                  onChange={(e) => setForm({ ...form, showQr: e.target.checked })}
                />
              </label>
              <input
                type="url"
                value={form.qrUrl}
                onChange={(e) => setForm({ ...form, qrUrl: e.target.value })}
                placeholder="https://book.loganathanm.in"
                className="w-full rounded-btn border border-blue-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Live Canvas Preview & Export */}
        <div className="space-y-4">
          <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">
                Live Poster Preview — {selectedFmt.label} ({selectedFmt.width}×{selectedFmt.height})
              </span>
              {rendering && <span className="text-blue-600 font-medium">Rendering...</span>}
            </div>

            <div className="flex items-center justify-center rounded-2xl bg-slate-900/95 p-4 min-h-[380px]">
              <canvas
                ref={canvasRef}
                className="max-h-[460px] w-auto max-w-full rounded-xl shadow-2xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleDownload('image/png')}
                className="btn-gold text-xs gap-1.5 justify-center"
              >
                <Download size={14} /> Download PNG
              </button>
              <button
                type="button"
                onClick={() => handleDownload('image/jpeg')}
                className="btn-gold-outline text-xs gap-1.5 justify-center"
              >
                <Download size={14} /> Download JPG
              </button>
              <button
                type="button"
                onClick={handleShareCreative}
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-btn bg-gradient-to-r from-pink-600 via-rose-500 to-amber-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-105"
              >
                <Instagram size={15} />
                <Share2 size={14} />
                <span>Share / Prepare for Instagram Story &amp; Socials</span>
                <ExternalLink size={12} />
              </button>
            </div>
          </div>

          {/* Generated Social Caption & Auto-Hashtags */}
          <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-bold text-slate-900">
                Auto-Generated Caption &amp; Hashtags ({language === 'ta' ? 'தமிழ்' : 'English'})
              </h3>
              <button
                type="button"
                onClick={() => handleCopyText(copyPack.fullPost, 'full', 'Full caption + hashtags copied!')}
                className="inline-flex items-center gap-1 rounded-btn bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700"
              >
                {copiedKey === 'full' ? <Check size={13} /> : <Copy size={13} />}
                <span>Copy Full Post</span>
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl border border-blue-100 bg-slate-50 p-3 font-sans text-xs text-slate-700 leading-relaxed">
              {copyPack.caption}
            </pre>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
              <p className="text-[11px] text-blue-800 break-words flex-1">{copyPack.hashtags}</p>
              <button
                type="button"
                onClick={() => handleCopyText(copyPack.hashtags, 'tags', 'Hashtags copied!')}
                className="shrink-0 rounded-btn border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700"
              >
                {copiedKey === 'tags' ? 'Copied' : 'Copy Tags'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Ad History */}
      <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card space-y-4">
        <h3 className="font-heading text-sm font-bold text-slate-900">
          Saved Ad Creative History ({historyItems.length})
        </h3>
        {historyItems.length === 0 ? (
          <p className="text-xs text-slate-500">
            Click &ldquo;Save Ad History&rdquo; above to archive your festival and offer creatives for quick re-use.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {historyItems.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-blue-100 bg-slate-50 p-3 flex flex-col justify-between gap-2.5"
              >
                {item.previewDataUrl && (
                  <img
                    src={item.previewDataUrl}
                    alt={item.title}
                    className="h-36 w-full rounded-lg object-cover bg-slate-900"
                  />
                )}
                <div className="text-xs">
                  <p className="font-heading font-bold text-slate-900 line-clamp-1">{item.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {item.formatId} • {item.createdAt ? formatIST(item.createdAt) : 'Saved'}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-blue-100">
                  <button
                    type="button"
                    onClick={() => {
                      if (!item.config) return;
                      setFormatId(item.config.formatId || 'ig-story');
                      setFestivalId(item.config.festivalId || '');
                      setLanguage(item.config.language || 'en');
                      setVariation(item.config.variation || 0);
                      setForm((prev) => ({ ...prev, ...item.config }));
                      toast.success('Loaded creative back into studio!');
                    }}
                    className="text-[11px] font-semibold text-blue-700 hover:underline"
                  >
                    Load in Studio
                  </button>
                  {canManage && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteDoc(doc(db, 'advertisements', item.id));
                        toast.success('Creative removed from history.');
                      }}
                      className="text-red-500 hover:opacity-75"
                      aria-label="Delete saved ad"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
