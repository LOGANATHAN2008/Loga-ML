import emailjs from '@emailjs/browser';
import { Calendar, Check, ChevronLeft, ChevronRight, Clock, Lock, Video } from 'lucide-react';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import SectionHeading from '../../components/ui/SectionHeading';
import { SITE } from '../../config/site';
import { WEBSITE_TEMPLATES } from '../../data/templates';
import { useAuth } from '../../context/AuthContext';
import { useDoc } from '../../hooks/useFirestore';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  createBooking,
  fetchAvailableSlots,
  fetchServices,
  getInitialServices,
} from '../../services/api';

const PENDING_BOOKING_KEY = 'loga_ml_pending_booking_v1';
const DRAFT_MAX_AGE_MS = 30 * 60 * 1000;

function readPendingBookingDraft() {
  try {
    const raw = sessionStorage.getItem(PENDING_BOOKING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.savedAt && Date.now() - parsed.savedAt > DRAFT_MAX_AGE_MS) {
      sessionStorage.removeItem(PENDING_BOOKING_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function savePendingBookingDraft(draft) {
  try {
    sessionStorage.setItem(
      PENDING_BOOKING_KEY,
      JSON.stringify({ ...draft, savedAt: Date.now() })
    );
  } catch {
    // ignore storage quota errors
  }
}

function clearPendingBookingDraft() {
  try {
    sessionStorage.removeItem(PENDING_BOOKING_KEY);
  } catch {
    // ignore storage errors
  }
}

const FEATURE_CHIPS = [
  'Contact form',
  'Payments',
  'Login',
  'Admin panel',
  'Blog',
  'Booking',
  'Multi-language',
  'SEO',
  'Other',
];

const BUDGET_RANGES = ['₹599 – ₹1,999', '₹2,000 – ₹3,999', '₹4,000 – ₹5,999', '₹6,000+'];

function getIstDateOptions(days = 30) {
  const istOffset = 5.5 * 60 * 60 * 1000;
  const nowIst = new Date(Date.now() + istOffset);
  const dates = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(nowIst.getTime() + i * 24 * 60 * 60 * 1000);
    const iso = d.toISOString().slice(0, 10);
    const weekday = new Date(`${iso}T00:00:00Z`).getUTCDay();
    dates.push({
      iso,
      weekday,
      dayName: new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', {
        weekday: 'short',
        timeZone: 'UTC',
      }),
      dayNum: new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        timeZone: 'UTC',
      }),
    });
  }
  return dates;
}

const initialState = {
  step: 1,
  name: '',
  email: '',
  phone: '',
  company: '',
  websiteOrInstagram: '',
  websiteType: 'Website Development',
  description: '',
  features: [],
  budgetRange: '₹599 – ₹1,999',
  referenceUrl: '',
  selectedDate: '',
  slotId: '',
  consentAccepted: false,
};

function reducer(state, action) {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };
    case 'TOGGLE_FEATURE': {
      const exists = state.features.includes(action.feature);
      return {
        ...state,
        features: exists
          ? state.features.filter((f) => f !== action.feature)
          : [...state.features, action.feature],
      };
    }
    case 'PREFILL':
      return {
        ...state,
        name: state.name || action.payload.name || '',
        email: state.email || action.payload.email || '',
        phone: state.phone || action.payload.phone || '',
        company: state.company || action.payload.company || '',
        websiteOrInstagram:
          state.websiteOrInstagram || action.payload.websiteOrInstagram || '',
      };
    case 'SET_STEP':
      return { ...state, step: action.step };
    default:
      return state;
  }
}

function getInitialBookingState(draft) {
  if (!draft) {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tplId = params.get('template')?.trim();
      const matchedTpl = tplId
        ? WEBSITE_TEMPLATES.find((t) => t.templateId === tplId || t.id === tplId)
        : null;
      if (matchedTpl) {
        return {
          ...initialState,
          websiteType: params.get('websiteType')?.trim() || initialState.websiteType,
          description: `Interested in customizing the ${matchedTpl.title} (${matchedTpl.templateId}) template for my business.`,
          referenceUrl: `${window.location.origin}${matchedTpl.demoUrl}`,
        };
      }
    }
    return initialState;
  }
  return {
    ...initialState,
    step: draft.selectedDate ? 3 : initialState.step,
    name: draft.name || '',
    email: draft.email || '',
    phone: draft.phone || '',
    company: draft.company || '',
    websiteOrInstagram: draft.websiteOrInstagram || '',
    websiteType: draft.websiteType || initialState.websiteType,
    description: draft.description || '',
    features: Array.isArray(draft.features) ? draft.features : [],
    budgetRange: draft.budgetRange || initialState.budgetRange,
    referenceUrl: draft.referenceUrl || '',
    selectedDate: draft.selectedDate || '',
    slotId: draft.slotId || '',
    consentAccepted: Boolean(draft.consentAccepted),
  };
}

function buildBookingPayload(src) {
  return {
    name: src.name.trim(),
    email: src.email.trim(),
    phone: src.phone.trim(),
    company: (src.company || '').trim(),
    websiteOrInstagram: (src.websiteOrInstagram || '').trim(),
    websiteType: src.websiteType,
    description: src.description.trim(),
    features: Array.isArray(src.features) ? src.features : [],
    budgetRange: src.budgetRange,
    referenceUrl: (src.referenceUrl || '').trim(),
    slotId: src.slotId,
    consentAccepted: Boolean(src.consentAccepted),
    termsVersion: SITE.legal.termsVersion,
    privacyVersion: SITE.legal.privacyVersion,
  };
}

export default function BookPage() {
  usePageMeta({
    title: 'Book a Consultation',
    description:
      'Schedule a free 30-minute Google Meet consultation in IST to discuss website packages, architecture, and delivery timelines.',
    canonicalPath: '/book',
  });
  const { firebaseUser, profile, loading: authLoading, getToken } = useAuth();
  const { data: availability } = useDoc('settings/availability');
  const [initialDraft] = useState(() => readPendingBookingDraft());
  const [state, dispatch] = useReducer(reducer, initialDraft, getInitialBookingState);
  const [services, setServices] = useState(() => getInitialServices(20));
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const prevSelectedDateRef = useRef(initialDraft?.selectedDate || '');
  const autoSubmitTriggeredRef = useRef(false);

  const dateOptions = useMemo(() => getIstDateOptions(30), []);

  useEffect(() => {
    fetchServices({ limit: 20 })
      .then((res) => setServices(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (firebaseUser || profile) {
      dispatch({
        type: 'PREFILL',
        payload: {
          name: profile?.name || firebaseUser?.displayName || '',
          email: profile?.email || firebaseUser?.email || '',
          phone: profile?.phone || '',
          company: profile?.company || '',
          websiteOrInstagram: profile?.websiteOrInstagram || '',
        },
      });
    }
  }, [firebaseUser, profile]);

  const blockedSet = useMemo(
    () => new Set(availability?.blockedDates || []),
    [availability]
  );

  const isDateDisabled = (opt) => {
    if (blockedSet.has(opt.iso)) return true;
    if (availability?.weekly) {
      return !availability.weekly[String(opt.weekday)];
    }
    return opt.weekday === 0;
  };

  useEffect(() => {
    if (!state.selectedDate) {
      const firstOpen = dateOptions.find((d) => !isDateDisabled(d));
      if (firstOpen) {
        dispatch({ type: 'SET_FIELD', field: 'selectedDate', value: firstOpen.iso });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateOptions, availability]);

  useEffect(() => {
    if (!state.selectedDate) return;
    let active = true;
    setLoadingSlots(true);
    if (prevSelectedDateRef.current !== state.selectedDate) {
      prevSelectedDateRef.current = state.selectedDate;
      dispatch({ type: 'SET_FIELD', field: 'slotId', value: '' });
    }

    fetchAvailableSlots(state.selectedDate)
      .then((res) => {
        if (active) setSlots(res.data?.slots || []);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Unable to load available slots.');
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [state.selectedDate]);

  const validateStep = (stepNum) => {
    const nextErrors = {};
    if (stepNum === 1) {
      if (state.name.trim().length < 2) nextErrors.name = 'Full name is required.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email.trim())) {
        nextErrors.email = 'Enter a valid email address.';
      }
      if (!/^(\+91[\-\s]?)?[6-9]\d{9}$/.test(state.phone.trim())) {
        nextErrors.phone = 'Enter a valid 10-digit Indian phone/WhatsApp number.';
      }
    } else if (stepNum === 2) {
      if (!state.websiteType) nextErrors.websiteType = 'Select a website type.';
      if (state.description.trim().length < 30) {
        nextErrors.description = 'Please describe your project (minimum 30 characters).';
      }
      if (!state.budgetRange) nextErrors.budgetRange = 'Select a budget range.';
    } else if (stepNum === 3) {
      if (!state.slotId) nextErrors.slotId = 'Please pick an IST consultation time slot.';
      if (!state.consentAccepted) {
        nextErrors.consentAccepted = 'Please agree to the Terms of Service and Privacy Policy.';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(state.step)) {
      dispatch({ type: 'SET_STEP', step: state.step + 1 });
    }
  };

  const handleBack = () => {
    setErrors({});
    dispatch({ type: 'SET_STEP', step: Math.max(1, state.step - 1) });
  };

  const sendBrowserBookingEmail = async (bookingData, formValues) => {
    const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const templateId =
      import.meta.env.VITE_EMAILJS_TEMPLATE_BOOKING || import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey) return null;

    const slotLabel = bookingData.slotStart
      ? new Date(bookingData.slotStart).toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          dateStyle: 'medium',
          timeStyle: 'short',
        })
      : formValues.slotId;

    const summaryText = [
      `Welcome to ${SITE.brand}`,
      `Hi ${formValues.name.trim()}, your consultation is confirmed!`,
      '',
      `Booking ID: ${bookingData.id}`,
      `Date & Time (IST): ${slotLabel}`,
      `Project Type: ${formValues.websiteType}`,
      '',
      `Thank you for choosing ${SITE.brand}!`,
      `${SITE.siteUrl} | ${SITE.email}`,
    ].join('\n');

    try {
      await emailjs.send(
        serviceId,
        templateId,
        {
          to_email: formValues.email.trim(),
          email: formValues.email.trim(),
          to_name: formValues.name.trim(),
          from_name: SITE.brand,
          from_email: formValues.email.trim(),
          subject: `Booking Confirmed (${bookingData.id}) — Loga ML`,
          message: summaryText,
          booking_id: bookingData.id,
          slot_ist: slotLabel,
          website_type: formValues.websiteType,
          budget_range: formValues.budgetRange,
          meet_link: bookingData.meetLink || 'Will be shared shortly by Loganathan M',
        },
        { publicKey }
      );
      return { sent: true, provider: 'emailjs_browser' };
    } catch (emailErr) {
      console.warn('[EmailJS] Browser booking email failed:', emailErr);
      return null;
    }
  };

  const submitBookingToServer = async (formValues) => {
    setSubmitting(true);
    try {
      const token = (await getToken()) || (await firebaseUser?.getIdToken());
      if (!token) {
        throw new Error('Please sign in to confirm your consultation booking.');
      }
      const res = await createBooking(buildBookingPayload(formValues), token);
      let finalBooking = res.data;
      if (!finalBooking?.emailDelivery?.sent) {
        const browserDelivery = await sendBrowserBookingEmail(finalBooking, formValues);
        if (browserDelivery?.sent) {
          finalBooking = { ...finalBooking, emailDelivery: browserDelivery };
        }
      }
      clearPendingBookingDraft();
      window.dispatchEvent(new CustomEvent('lml:booking-created'));
      toast.success(
        finalBooking?.emailDelivery?.sent
          ? `Booked! Confirmation email sent to ${formValues.email.trim()}.`
          : 'Consultation booked & saved to your client account!'
      );
      navigate(`/book/success/${finalBooking.id}`, { state: { booking: finalBooking } });
    } catch (err) {
      if (err.status === 401) {
        savePendingBookingDraft({ ...formValues, autoSubmit: true });
        toast.error('Please sign in to your client account to submit this booking.');
        navigate('/login?view=form&redirect=%2Fbook');
        return;
      }
      toast.error(err.message || 'Unable to book slot. Try another time.');
      if (err.status === 409) {
        clearPendingBookingDraft();
        dispatch({ type: 'SET_FIELD', field: 'slotId', value: '' });
        fetchAvailableSlots(formValues.selectedDate || state.selectedDate)
          .then((r) => setSlots(r.data?.slots || []))
          .catch(() => {});
      }
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (authLoading || !firebaseUser || !initialDraft?.autoSubmit) return;
    if (autoSubmitTriggeredRef.current) return;
    autoSubmitTriggeredRef.current = true;
    // Clear autoSubmit flag while keeping details until API succeeds cleanly
    savePendingBookingDraft({ ...initialDraft, autoSubmit: false });
    submitBookingToServer(initialDraft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, firebaseUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep(3)) return;

    if (!firebaseUser) {
      savePendingBookingDraft({ ...state, autoSubmit: true });
      toast('Please sign in to your client account to complete booking.', { icon: '🔒' });
      navigate('/login?view=form&redirect=%2Fbook');
      return;
    }

    await submitBookingToServer(state);
  };

  const inputClass =
    'min-h-[48px] w-full rounded-btn border border-blue-200 bg-slate-50 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none';

  return (
    <section className="section-luxury">
      <div className="container-luxury max-w-4xl">
        <SectionHeading
          as="h1"
          eyebrow="Free Google Meet Consultation"
          title="Book Your 30-Minute Strategy Call"
          description="Pick your time in IST, share your project goals, and get an instant Google Meet invite."
        />

        {/* Progress Bar */}
        <ol className="mb-10 grid grid-cols-3 gap-3">
          {[
            { num: 1, label: 'Customer Details' },
            { num: 2, label: 'Your Project' },
            { num: 3, label: 'Pick a Time (IST)' },
          ].map((item) => {
            const active = state.step === item.num;
            const done = state.step > item.num;
            return (
              <li
                key={item.num}
                className={`rounded-card border p-3.5 text-center transition-colors ${
                  active
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : done
                      ? 'border-blue-300 bg-white text-slate-900'
                      : 'border-blue-100 bg-white/70 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-center gap-2 font-heading text-xs font-bold">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${
                      done || active ? 'bg-blue-600 text-white' : 'bg-blue-50 text-slate-500'
                    }`}
                  >
                    {done ? <Check size={14} /> : item.num}
                  </span>
                  <span className="hidden sm:inline">{item.label}</span>
                </div>
              </li>
            );
          })}
        </ol>

        <form
          onSubmit={handleSubmit}
          className="rounded-card border border-blue-200 bg-white p-6 sm:p-8 shadow-gold-glow"
        >
          {state.step === 1 && (
            <div className="space-y-5">
              <h2 className="font-heading text-xl font-bold text-slate-900">Step 1: Your Details</h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="bk-name" className="block text-sm font-medium text-slate-900 mb-1.5">
                    Full Name <span className="text-blue-600">*</span>
                  </label>
                  <input
                    id="bk-name"
                    type="text"
                    value={state.name}
                    onChange={(e) =>
                      dispatch({ type: 'SET_FIELD', field: 'name', value: e.target.value })
                    }
                    className={inputClass}
                  />
                  {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
                </div>

                <div>
                  <label htmlFor="bk-email" className="block text-sm font-medium text-slate-900 mb-1.5">
                    Email <span className="text-blue-600">*</span>
                  </label>
                  <input
                    id="bk-email"
                    type="email"
                    inputMode="email"
                    value={state.email}
                    onChange={(e) =>
                      dispatch({ type: 'SET_FIELD', field: 'email', value: e.target.value })
                    }
                    className={inputClass}
                  />
                  {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="bk-phone" className="block text-sm font-medium text-slate-900 mb-1.5">
                    Phone / WhatsApp <span className="text-blue-600">*</span>
                  </label>
                  <input
                    id="bk-phone"
                    type="tel"
                    inputMode="tel"
                    placeholder="+91 98765 43210"
                    value={state.phone}
                    onChange={(e) =>
                      dispatch({ type: 'SET_FIELD', field: 'phone', value: e.target.value })
                    }
                    className={inputClass}
                  />
                  {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
                </div>

                <div>
                  <label htmlFor="bk-company" className="block text-sm font-medium text-slate-900 mb-1.5">
                    Company / Brand Name
                  </label>
                  <input
                    id="bk-company"
                    type="text"
                    value={state.company}
                    onChange={(e) =>
                      dispatch({ type: 'SET_FIELD', field: 'company', value: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="bk-web" className="block text-sm font-medium text-slate-900 mb-1.5">
                  Existing Website or Instagram Handle
                </label>
                <input
                  id="bk-web"
                  type="text"
                  placeholder="https://... or @yourbrand"
                  value={state.websiteOrInstagram}
                  onChange={(e) =>
                    dispatch({
                      type: 'SET_FIELD',
                      field: 'websiteOrInstagram',
                      value: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {state.step === 2 && (
            <div className="space-y-5">
              <h2 className="font-heading text-xl font-bold text-slate-900">Step 2: Your Project</h2>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="bk-type" className="block text-sm font-medium text-slate-900 mb-1.5">
                    Website Type <span className="text-blue-600">*</span>
                  </label>
                  <select
                    id="bk-type"
                    value={state.websiteType}
                    onChange={(e) =>
                      dispatch({ type: 'SET_FIELD', field: 'websiteType', value: e.target.value })
                    }
                    className={inputClass}
                  >
                    {(services.length
                      ? services
                      : [
                          { title: 'Website Development' },
                          { title: 'E-commerce Development' },
                          { title: 'Booking Website' },
                          { title: 'Web Application' },
                        ]
                    ).map((s) => (
                      <option key={s.title} value={s.title}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="bk-budget" className="block text-sm font-medium text-slate-900 mb-1.5">
                    Estimated Budget <span className="text-blue-600">*</span>
                  </label>
                  <select
                    id="bk-budget"
                    value={state.budgetRange}
                    onChange={(e) =>
                      dispatch({ type: 'SET_FIELD', field: 'budgetRange', value: e.target.value })
                    }
                    className={inputClass}
                  >
                    {BUDGET_RANGES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="bk-desc" className="text-sm font-medium text-slate-900">
                    Project Description <span className="text-blue-600">*</span>
                  </label>
                  <span className="text-xs text-slate-500">
                    {state.description.trim().length} / 30 min chars
                  </span>
                </div>
                <textarea
                  id="bk-desc"
                  rows={4}
                  value={state.description}
                  onChange={(e) =>
                    dispatch({ type: 'SET_FIELD', field: 'description', value: e.target.value })
                  }
                  placeholder="Describe your business, goals, and key pages you need..."
                  className="w-full rounded-btn border border-blue-200 bg-slate-50 p-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-red-600">{errors.description}</p>
                )}
              </div>

              <div>
                <p className="text-sm font-medium text-slate-900 mb-2">Required Features</p>
                <div className="flex flex-wrap gap-2">
                  {FEATURE_CHIPS.map((feature) => {
                    const selected = state.features.includes(feature);
                    return (
                      <button
                        key={feature}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => dispatch({ type: 'TOGGLE_FEATURE', feature })}
                        className={`min-h-[40px] rounded-btn px-3.5 text-xs font-medium transition-colors ${
                          selected
                            ? 'bg-blue-600 text-white font-semibold'
                            : 'border border-blue-200 bg-slate-50 text-slate-700 hover:border-blue-500 hover:text-blue-600'
                        }`}
                      >
                        {feature}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="bk-ref" className="block text-sm font-medium text-slate-900 mb-1.5">
                  Reference Website (Optional)
                </label>
                <input
                  id="bk-ref"
                  type="url"
                  placeholder="https://example.com"
                  value={state.referenceUrl}
                  onChange={(e) =>
                    dispatch({ type: 'SET_FIELD', field: 'referenceUrl', value: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {state.step === 3 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-xl font-bold text-slate-900">
                  Step 3: Pick Date &amp; Time (IST)
                </h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                  <Video size={15} />
                  <span>30-min Google Meet</span>
                </span>
              </div>

              <div>
                <p className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-600">
                  <Calendar size={14} className="text-blue-600" />
                  <span>Select an available date (Sundays &amp; blocked dates disabled)</span>
                </p>
                <div className="flex gap-2.5 overflow-x-auto pb-2">
                  {dateOptions.map((opt) => {
                    const disabled = isDateDisabled(opt);
                    const active = state.selectedDate === opt.iso;
                    return (
                      <button
                        key={opt.iso}
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          dispatch({ type: 'SET_FIELD', field: 'selectedDate', value: opt.iso })
                        }
                        className={`min-w-[76px] min-h-[68px] shrink-0 rounded-xl border p-2 text-center transition-all ${
                          disabled
                            ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                            : active
                              ? 'border-blue-600 bg-blue-600 text-white font-semibold shadow-gold-glow'
                              : 'border-blue-200 bg-white text-slate-900 hover:border-blue-500'
                        }`}
                      >
                        <div className="text-[11px] uppercase">{opt.dayName}</div>
                        <div className="mt-1 font-heading text-sm font-bold">{opt.dayNum}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-600">
                  <Clock size={14} className="text-blue-600" />
                  <span>Available slots for {state.selectedDate} (Asia/Kolkata)</span>
                </p>

                {loadingSlots ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div key={i} className="h-11 rounded-btn bg-blue-50 animate-pulse" />
                    ))}
                  </div>
                ) : slots.length === 0 ? (
                  <p className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 text-sm text-slate-600">
                    No open slots left on this date (slots within 2 hours are hidden). Please pick
                    another day.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {slots.map((slot) => {
                      const selected = state.slotId === slot.slotId;
                      return (
                        <button
                          key={slot.slotId}
                          type="button"
                          onClick={() =>
                            dispatch({ type: 'SET_FIELD', field: 'slotId', value: slot.slotId })
                          }
                          className={`min-h-[44px] rounded-btn border px-3 text-xs font-medium transition-colors ${
                            selected
                              ? 'border-blue-600 bg-blue-600 text-white font-bold'
                              : 'border-blue-200 bg-white text-slate-900 hover:border-blue-500'
                          }`}
                        >
                          {slot.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                {errors.slotId && <p className="mt-2 text-xs text-red-600">{errors.slotId}</p>}
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 border-t border-blue-100 pt-5 space-y-3">
            {state.step === 3 && (
              <div className="space-y-3">
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-blue-200 bg-white p-3.5 text-xs leading-relaxed text-slate-600 hover:border-blue-300">
                  <input
                    type="checkbox"
                    checked={state.consentAccepted}
                    onChange={(e) =>
                      dispatch({
                        type: 'SET_FIELD',
                        field: 'consentAccepted',
                        value: e.target.checked,
                      })
                    }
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
                    </a>{' '}
                    to schedule this free consultation and receive booking emails.
                  </span>
                </label>
                {errors.consentAccepted && (
                  <p className="text-xs text-red-600">{errors.consentAccepted}</p>
                )}

                <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2.5 text-xs text-slate-700">
                  <Lock size={14} className="shrink-0 text-blue-600" aria-hidden="true" />
                  {firebaseUser ? (
                    <span>
                      Signed in as <strong className="text-slate-900">{firebaseUser.email}</strong>{' '}
                      — booking will be saved to your client account.
                    </span>
                  ) : (
                    <span>
                      Client login is required on submit — clicking{' '}
                      <strong className="text-slate-900">Login &amp; Book Meeting</strong> opens
                      Client Login and saves your booking automatically.
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-4">
              {state.step > 1 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  className="btn-gold-outline min-h-[44px] gap-1.5"
                >
                  <ChevronLeft size={16} />
                  <span>Back</span>
                </button>
              ) : (
                <div />
              )}

              {state.step < 3 ? (
                <button type="button" onClick={handleNext} className="btn-gold min-h-[44px] gap-1.5">
                  <span>Next</span>
                  <ChevronRight size={16} />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || !state.slotId || !state.consentAccepted}
                  className="btn-gold min-h-[48px] disabled:opacity-50"
                >
                  {submitting
                    ? 'Saving Booking...'
                    : firebaseUser
                      ? 'Book Meeting'
                      : 'Login & Book Meeting'}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
