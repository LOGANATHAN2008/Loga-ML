import emailjs from '@emailjs/browser';
import { CheckCircle2, Github, Globe, Instagram, Linkedin, Mail, MapPin, MessageCircle, Send } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import SectionHeading from '../components/ui/SectionHeading';
import { SITE } from '../config/site';
import { useSettings } from '../context/SettingsContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { submitContactMessage } from '../services/api';

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  message: '',
  website: '',
};

function validateForm(values) {
  const errors = {};
  if (values.name.trim().length < 2) errors.name = 'Please enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (values.phone.trim().length < 7) {
    errors.phone = 'Please enter a valid phone or WhatsApp number.';
  }
  if (values.message.trim().length < 10) {
    errors.message = 'Please share at least 10 characters about your project.';
  }
  return errors;
}

export default function ContactPage() {
  const site = useSettings('site');
  const brand = site?.brand || SITE.brand;
  const owner = site?.owner || SITE.owner;
  const email = site?.contact?.email || SITE.email;
  const location = site?.contact?.address || SITE.location;
  const waRaw = String(site?.contact?.whatsapp || SITE.whatsapp || '917010123479').replace(/\D/g, '');
  const waHref = `https://wa.me/${waRaw.length === 10 ? `91${waRaw}` : waRaw}?text=${encodeURIComponent(
    `Hi ${owner}, I visited ${brand} and would like to discuss a website project.`
  )}`;
  const socials = {
    website: site?.socials?.website || SITE.website,
    github: site?.socials?.github || SITE.github,
    linkedin: site?.socials?.linkedin || SITE.linkedin,
    instagram: site?.socials?.instagram || SITE.instagram,
  };

  usePageMeta({
    title: 'Contact Us',
    description: `Contact ${brand} by email (${email}), WhatsApp, or project inquiry form.`,
    canonicalPath: '/contact',
  });
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (sentSuccess) setSentSuccess(false);
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validateForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        message: form.message.trim(),
        website: form.website,
      });

      const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
      const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
      const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

      if (!form.website && serviceId && templateId && publicKey) {
        try {
          const sentAtIst = new Date().toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            dateStyle: 'medium',
            timeStyle: 'short',
          });
          await emailjs.send(
            serviceId,
            templateId,
            {
              to_email: email,
              email,
              to_name: owner,
              subject: `New Contact Message from ${form.name.trim()} — ${brand}`,
              from_name: form.name.trim(),
              from_email: form.email.trim(),
              phone: form.phone.trim(),
              booking_id: 'Contact Inquiry',
              slot_ist: sentAtIst,
              website_type: 'Contact Form',
              message: `${form.message.trim()}\n\nFrom: ${form.name.trim()} (${form.email.trim()} | ${form.phone.trim()})`,
            },
            { publicKey }
          );
        } catch (emailErr) {
          console.warn('[EmailJS] Browser dispatch skipped/failed:', emailErr);
        }
      }

      toast.success('Message sent! We will get back to you shortly.');
      setSentSuccess(true);
      setForm(INITIAL_FORM);
      setErrors({});
    } catch (err) {
      toast.error(err.message || 'Failed to send message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section-luxury">
      <div className="container-luxury">
        <SectionHeading
          as="h1"
          eyebrow="Contact"
          title="Let’s Build Something Exceptional"
          description="Send a quick inquiry using the form below or connect directly over WhatsApp and email."
        />

        <div className="grid gap-8 lg:grid-cols-5 items-start">
          {/* Contact Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-3 rounded-card border border-blue-200 bg-white p-6 sm:p-8 shadow-card space-y-5"
          >
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="contact-website">Leave this field empty</label>
              <input
                id="contact-website"
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={handleChange}
              />
            </div>

            <div>
              <label htmlFor="contact-name" className="block text-sm font-medium text-slate-900 mb-2">
                Full Name <span className="text-blue-600">*</span>
              </label>
              <input
                id="contact-name"
                name="name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={handleChange}
                aria-invalid={Boolean(errors.name)}
                placeholder="Your full name"
                className="min-h-[48px] w-full rounded-btn border border-blue-200 bg-slate-50 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
              {errors.name && <p className="mt-1.5 text-xs text-red-600">{errors.name}</p>}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-email" className="block text-sm font-medium text-slate-900 mb-2">
                  Email Address <span className="text-blue-600">*</span>
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.email)}
                  placeholder="you@example.com"
                  className="min-h-[48px] w-full rounded-btn border border-blue-200 bg-slate-50 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
                {errors.email && <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="contact-phone" className="block text-sm font-medium text-slate-900 mb-2">
                  Phone / WhatsApp <span className="text-blue-600">*</span>
                </label>
                <input
                  id="contact-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.phone)}
                  placeholder="+91 98765 43210"
                  className="min-h-[48px] w-full rounded-btn border border-blue-200 bg-slate-50 px-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
                {errors.phone && <p className="mt-1.5 text-xs text-red-600">{errors.phone}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-sm font-medium text-slate-900 mb-2">
                Project Details / Message <span className="text-blue-600">*</span>
              </label>
              <textarea
                id="contact-message"
                name="message"
                rows={5}
                value={form.message}
                onChange={handleChange}
                aria-invalid={Boolean(errors.message)}
                placeholder="Tell us about your business, website goals, and timeline..."
                className="w-full rounded-btn border border-blue-200 bg-slate-50 p-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
              {errors.message && <p className="mt-1.5 text-xs text-red-600">{errors.message}</p>}
            </div>

            {sentSuccess && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800"
              >
                <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-semibold">Inquiry delivered!</p>
                  <p className="text-emerald-700 mt-0.5">
                    We have received your message in real time and will respond shortly via phone, WhatsApp, or email.
                  </p>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-gold min-h-[48px] w-full gap-2 disabled:opacity-60"
            >
              <Send size={17} aria-hidden="true" />
              <span>{submitting ? 'Sending Message...' : 'Send Message'}</span>
            </button>
          </form>

          {/* Direct Channels & Social Cards */}
          <div className="lg:col-span-2 space-y-5">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="card-luxury block p-6"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600">
                  <MessageCircle size={24} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-heading text-base font-semibold text-slate-900">WhatsApp Chat</h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Instant discussion with {owner}
                  </p>
                </div>
              </div>
            </a>

            <a href={`mailto:${email}`} className="card-luxury block p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
                  <Mail size={24} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-heading text-base font-semibold text-slate-900">Email</h2>
                  <p className="text-xs font-medium text-blue-600 mt-0.5">{email}</p>
                </div>
              </div>
            </a>

            <div className="card-luxury p-6">
              <div className="flex items-center gap-4 mb-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
                  <MapPin size={24} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-heading text-base font-semibold text-slate-900">Studio Location</h2>
                  <p className="text-xs text-slate-600 mt-0.5">{location}</p>
                </div>
              </div>

              <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-blue-700 mb-3">
                Social Profiles
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {socials.website && (
                  <a
                    href={socials.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] items-center gap-2 rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 hover:border-blue-500 hover:text-blue-600"
                  >
                    <Globe size={15} className="text-blue-600" aria-hidden="true" />
                    <span>Website</span>
                  </a>
                )}
                {socials.github && (
                  <a
                    href={socials.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] items-center gap-2 rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 hover:border-blue-500 hover:text-blue-600"
                  >
                    <Github size={15} className="text-blue-600" aria-hidden="true" />
                    <span>GitHub</span>
                  </a>
                )}
                {socials.linkedin && socials.linkedin !== 'TODO' && (
                  <a
                    href={socials.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] items-center gap-2 rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 hover:border-blue-500 hover:text-blue-600"
                  >
                    <Linkedin size={15} className="text-blue-600" aria-hidden="true" />
                    <span>LinkedIn</span>
                  </a>
                )}
                {socials.instagram && socials.instagram !== 'TODO' && (
                  <a
                    href={socials.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] items-center gap-2 rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 hover:border-blue-500 hover:text-blue-600"
                  >
                    <Instagram size={15} className="text-blue-600" aria-hidden="true" />
                    <span>Instagram</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
