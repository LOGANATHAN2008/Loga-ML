import { HelpCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FaqAccordion from '../components/ui/FaqAccordion';
import SectionHeading from '../components/ui/SectionHeading';
import { EmptyState } from '../components/ui/Skeleton';
import { usePageMeta } from '../hooks/usePageMeta';
import { fetchFaqs, getInitialFaqs } from '../services/api';

export default function FaqPage() {
  usePageMeta({
    title: 'FAQ',
    description:
      'Frequently asked questions about free Google Meet consultations, INR website packages, Razorpay billing, and live project tracking.',
    canonicalPath: '/faq',
  });
  const [faqs, setFaqs] = useState(() => getInitialFaqs(50));

  useEffect(() => {
    let active = true;
    fetchFaqs({ limit: 50 })
      .then((res) => {
        if (active && Array.isArray(res?.data) && res.data.length > 0) {
          setFaqs(res.data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="section-luxury">
      <div className="container-luxury max-w-4xl">
        <SectionHeading
          as="h1"
          eyebrow="FAQ"
          title="Frequently Asked Questions"
          description="Everything you need to know about booking a free consultation, packages, Razorpay payments, and live delivery tracking."
        />

        {faqs.length === 0 ? (
          <EmptyState
            icon={<HelpCircle size={24} className="text-blue-600" aria-hidden="true" />}
            title="No FAQs Available"
            description="Have a specific question about your project? Reach out directly and we will respond shortly."
            action={
              <Link to="/contact" className="btn-gold min-h-[44px]">
                Contact Us
              </Link>
            }
          />
        ) : (
          <FaqAccordion faqs={faqs} headingAs="h2" />
        )}

        <div className="mt-12 rounded-card border border-blue-200 bg-white p-7 text-center shadow-card">
          <h2 className="font-heading text-xl font-semibold text-slate-900">Still have questions?</h2>
          <p className="mt-2 text-sm text-slate-600">
            Chat with us on WhatsApp, send a message, or schedule a free Google Meet session.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link to="/contact" className="btn-gold-outline min-h-[44px]">
              Contact Form
            </Link>
            <Link to="/book" className="btn-gold min-h-[44px]">
              Book Free Consultation
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
