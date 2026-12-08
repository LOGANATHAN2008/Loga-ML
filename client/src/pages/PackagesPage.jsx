import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Check, Download, ExternalLink, FileText, Minus, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import PackageCard from '../components/cards/PackageCard';
import AdditionalServicesSection from '../components/ui/AdditionalServicesSection';
import FadeUp from '../components/ui/FadeUp';
import SectionHeading from '../components/ui/SectionHeading';
import { db } from '../config/firebase';
import { useSettings } from '../context/SettingsContext';
import { PACKAGE_COMPARISON_ROWS } from '../data/siteContent';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  downloadSampleInvoicePdf,
  fetchPackages,
  getInitialPackages,
  getSampleInvoicePdfUrl,
  subscribeCatalogChanges,
} from '../services/api';
import { formatINR } from '../utils/format';
import { getEffectivePackagePrice, isOfferWindowActive } from '../utils/offers';

function CellValue({ value }) {
  if (value === true) {
    return <Check size={18} className="mx-auto text-blue-600" aria-label="Included" />;
  }
  if (value === false) {
    return <Minus size={18} className="mx-auto text-slate-300" aria-label="Not included" />;
  }
  return <span className="text-xs font-medium text-slate-900">{value}</span>;
}

export default function PackagesPage() {
  usePageMeta({
    title: 'Website Packages',
    description:
      'Compare Basic (₹599), Standard (₹1,999), Premium (₹3,999), and E-commerce (₹5,999) website packages from Loga ML.',
    canonicalPath: '/packages',
  });
  const offers = useSettings('offers');
  const [packages, setPackages] = useState(() => getInitialPackages(20));
  const [downloadingSample, setDownloadingSample] = useState(false);

  const handleDownloadSample = async () => {
    setDownloadingSample(true);
    try {
      await downloadSampleInvoicePdf({ packageSlug: 'standard' });
    } catch (err) {
      toast.error(err.message || 'Unable to download sample invoice.');
    } finally {
      setDownloadingSample(false);
    }
  };

  useEffect(() => {
    let active = true;
    const refreshPkgs = () =>
      fetchPackages({ limit: 20 })
        .then((res) => {
          if (active && Array.isArray(res?.data) && res.data.length > 0) {
            setPackages(res.data);
          }
        })
        .catch(() => {});

    refreshPkgs();

    const unsubPkgs = onSnapshot(
      query(collection(db, 'packages'), orderBy('sortOrder', 'asc')),
      (snap) => {
        if (!active || snap.empty) return;
        const live = snap.docs
          .map((d) => ({ id: d.id, slug: d.id, ...d.data() }))
          .filter((p) => p.isActive !== false);
        if (live.length > 0) setPackages(live);
      },
      () => {}
    );

    const unsubBroadcast = subscribeCatalogChanges((key) => {
      if (!active) return;
      if (!key || key === 'all' || key === 'packages') refreshPkgs();
    });

    return () => {
      active = false;
      unsubPkgs();
      unsubBroadcast();
    };
  }, []);

  const comparisonRows =
    Array.isArray(offers?.comparisonRows) && offers.comparisonRows.length > 0
      ? offers.comparisonRows
      : PACKAGE_COMPARISON_ROWS;
  const activeFestivalOffer = isOfferWindowActive(offers?.festivalOffer) ? offers.festivalOffer : null;
  const activeEarlyBird = offers?.earlyBird?.enabled ? offers.earlyBird : null;
  const activeBulk = offers?.bulkDiscount?.enabled ? offers.bulkDiscount : null;

  return (
    <section className="section-luxury">
      <div className="container-luxury">
        <SectionHeading
          as="h1"
          eyebrow="Packages & Pricing"
          title="Choose the Right Package for Your Launch"
          description="Every package includes clean responsive code, live project tracking, and dedicated handover. Pay safely in INR via Razorpay."
        />

        {(activeFestivalOffer || activeEarlyBird || activeBulk) && (
          <div className="mb-8 rounded-card border border-emerald-200 bg-emerald-50/75 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Sparkles size={18} className="mt-0.5 text-emerald-700 shrink-0" />
              <div className="text-xs sm:text-sm space-y-0.5">
                {activeFestivalOffer && (
                  <p className="font-semibold text-emerald-900">
                    {activeFestivalOffer.title} — {activeFestivalOffer.discountPercent}% OFF
                    {activeFestivalOffer.couponCode && !activeFestivalOffer.autoApply && (
                      <span className="ml-2 rounded bg-white px-2 py-0.5 font-mono text-xs text-emerald-700 border border-emerald-200">
                        Use code: {activeFestivalOffer.couponCode}
                      </span>
                    )}
                  </p>
                )}
                {activeEarlyBird && (
                  <p className="text-emerald-800">
                    {activeEarlyBird.title}: {activeEarlyBird.discountPercent}% bonus (
                    {activeEarlyBird.maxSlotsLeft} slots left)
                  </p>
                )}
                {activeBulk && <p className="text-emerald-800">{activeBulk.label}</p>}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {packages.map((pkg, idx) => (
            <FadeUp key={pkg.id} delay={idx * 0.03}>
              <PackageCard pkg={pkg} />
            </FadeUp>
          ))}
        </div>

        {/* Additional Services Add-ons */}
        <AdditionalServicesSection id="additional-services" className="mt-20" />

        {/* Compare Table */}
        <div className="mt-20">
          <h2 className="font-heading text-2xl font-bold text-slate-900 text-center mb-3">
            Compare Packages Side by Side
          </h2>
          <p className="text-sm text-slate-600 text-center mb-8">
            See exact inclusions across pages, speed tuning, admin controls, and online payments.
          </p>

          <div className="overflow-x-auto rounded-card border border-blue-200 bg-white shadow-card">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-blue-100 bg-blue-50">
                  <th scope="col" className="px-6 py-4 font-heading text-sm font-semibold text-slate-900">
                    Capability
                  </th>
                  {(packages.length
                    ? packages
                    : [
                        { id: 'basic', name: 'Basic', pricePaise: 59900 },
                        { id: 'standard', name: 'Standard', pricePaise: 199900 },
                        { id: 'premium', name: 'Premium', pricePaise: 399900 },
                        { id: 'e-commerce', name: 'E-commerce', pricePaise: 599900 },
                      ]
                  ).map((pkg) => {
                    const slug = pkg.slug || pkg.id;
                    const { effectivePaise } = getEffectivePackagePrice(pkg, offers);
                    return (
                      <th
                        key={slug}
                        scope="col"
                        className="px-5 py-4 text-center font-heading text-sm font-semibold text-slate-900"
                      >
                        <div>{pkg.name}</div>
                        <div className="text-xs font-semibold text-blue-600 mt-0.5">
                          {formatINR(effectivePaise)}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                {comparisonRows.map((row) => (
                  <tr key={row.feature} className="hover:bg-blue-50/40">
                    <th scope="row" className="px-6 py-4 text-sm font-medium text-slate-700">
                      {row.feature}
                    </th>
                    {(packages.length
                      ? packages
                      : [
                          { id: 'basic' },
                          { id: 'standard' },
                          { id: 'premium' },
                          { id: 'e-commerce' },
                        ]
                    ).map((pkg) => {
                      const slug = pkg.slug || pkg.id;
                      return (
                        <td key={slug} className="px-5 py-4 text-center">
                          <CellValue value={row.values?.[slug] ?? false} />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sample PDF Invoice Card */}
        <div className="mt-16 mx-auto max-w-3xl rounded-card border border-blue-200 bg-gradient-to-r from-blue-50 via-white to-blue-50 p-7 shadow-card">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-white text-blue-600 shadow-sm">
                <FileText size={24} aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-heading text-lg font-bold text-slate-900">
                  Sample Payment Invoice (PDF Format)
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-600">
                  Every paid order automatically generates an official PDF invoice showing your package,
                  add-ons, coupon discount, and Razorpay Payment ID.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <a
                href={getSampleInvoicePdfUrl({ packageSlug: 'standard' })}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold-outline min-h-[42px] px-4 py-2 text-xs gap-1.5"
              >
                <ExternalLink size={14} aria-hidden="true" />
                <span>Preview PDF</span>
              </a>
              <button
                type="button"
                disabled={downloadingSample}
                onClick={handleDownloadSample}
                className="btn-gold min-h-[42px] px-4 py-2 text-xs gap-1.5 disabled:opacity-60"
              >
                <Download size={14} aria-hidden="true" />
                <span>{downloadingSample ? 'Generating...' : 'Download Sample PDF'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-10 rounded-card border border-blue-200 bg-white p-8 text-center shadow-card">
          <h3 className="font-heading text-xl font-semibold text-slate-900">
            Need a Custom Web Application?
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
            Book a free consultation call and we will scope custom integrations, dashboards, or
            workflow automations tailored to your budget.
          </p>
          <Link to="/book" className="btn-gold mt-5 min-h-[44px]">
            Schedule Free Consultation
          </Link>
        </div>
      </div>
    </section>
  );
}
