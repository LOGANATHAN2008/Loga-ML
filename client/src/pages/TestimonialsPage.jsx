import { MessageSquareQuote, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FadeUp from '../components/ui/FadeUp';
import SectionHeading from '../components/ui/SectionHeading';
import { EmptyState, ServiceCardSkeleton } from '../components/ui/Skeleton';
import { ReviewCard } from '../components/ui/TestimonialsCarousel';
import { usePageMeta } from '../hooks/usePageMeta';
import { fetchReviews, getInitialReviews } from '../services/api';

export default function TestimonialsPage() {
  usePageMeta({
    title: 'Testimonials',
    description: 'Read verified reviews and project ratings from Loga ML website clients.',
    canonicalPath: '/testimonials',
  });
  const initReviews = getInitialReviews();
  const [reviews, setReviews] = useState(() => initReviews.items);
  const [summary, setSummary] = useState(() => initReviews.summary);
  const [loading, setLoading] = useState(() => !initReviews.hasCached);

  useEffect(() => {
    let active = true;
    fetchReviews({ limit: 24 })
      .then((res) => {
        if (!active) return;
        setReviews(res.data || []);
        setSummary(res.summary || { total: 0, averageRating: 0 });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="section-luxury">
      <div className="container-luxury">
        <SectionHeading
          as="h1"
          eyebrow="Client Testimonials"
          title="Verified Feedback From Delivered Projects"
          description="Every review comes directly from a verified Loga ML client after project completion and admin approval."
        />

        {summary.total > 0 && (
          <div className="mx-auto mb-12 flex max-w-md items-center justify-center gap-6 rounded-card border border-blue-200 bg-white px-6 py-4 shadow-card">
            <div className="flex items-center gap-2">
              <Star size={22} className="fill-blue-600 text-blue-600" aria-hidden="true" />
              <span className="font-heading text-2xl font-bold text-blue-700">
                {summary.averageRating}
              </span>
              <span className="text-xs text-slate-500">/ 5.0</span>
            </div>
            <div className="h-6 w-px bg-blue-200" aria-hidden="true" />
            <p className="text-sm text-slate-600">
              Based on <strong className="text-slate-900">{summary.total}</strong> verified reviews
            </p>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <ServiceCardSkeleton key={idx} />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="mx-auto max-w-2xl">
            <EmptyState
              icon={<MessageSquareQuote size={24} className="text-blue-600" aria-hidden="true" />}
              title="No Public Client Reviews Yet"
              description="Reviews are unlocked automatically once a client project reaches the Completed stage and is approved for display."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/portfolio" className="btn-gold-outline min-h-[44px]">
                    View Portfolio
                  </Link>
                  <Link to="/book" className="btn-gold min-h-[44px]">
                    Book Free Consultation
                  </Link>
                </div>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review, idx) => (
              <FadeUp key={review.id} delay={idx * 0.04}>
                <ReviewCard review={review} />
              </FadeUp>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
