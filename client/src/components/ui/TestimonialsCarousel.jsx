import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatIST } from '../../utils/format';

export function ReviewStars({ rating }) {
  return (
    <div className="flex items-center gap-1" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          size={16}
          className={value <= rating ? 'fill-blue-600 text-blue-600' : 'text-slate-300'}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function ReviewCard({ review }) {
  return (
    <article className="card-luxury p-7 flex flex-col justify-between gap-5">
      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          <ReviewStars rating={review.rating} />
          <Quote size={20} className="text-blue-300" aria-hidden="true" />
        </div>
        <p className="text-base leading-relaxed text-slate-800">“{review.comment}”</p>
      </div>
      <div className="border-t border-blue-100 pt-4 flex items-center justify-between gap-3">
        <div>
          <p className="font-heading text-sm font-semibold text-slate-900">
            {review.userName || review.customer_name}
          </p>
          <p className="text-xs text-slate-500">
            {review.customer_company ? `${review.customer_company} • ` : ''}
            {review.projectTitle || review.project_title}
          </p>
        </div>
        {(review.createdAt || review.created_at) && (
          <span className="text-xs text-slate-500">
            {formatIST(review.createdAt || review.created_at, { timeStyle: undefined })}
          </span>
        )}
      </div>
    </article>
  );
}

export default function TestimonialsCarousel({ reviews = [], loading = false }) {
  const [index, setIndex] = useState(0);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl rounded-card border border-blue-100 bg-white p-8 animate-pulse">
        <div className="h-4 w-28 rounded bg-blue-50 mb-4" />
        <div className="h-5 w-full rounded bg-slate-100 mb-2" />
        <div className="h-5 w-3/4 rounded bg-slate-100 mb-6" />
        <div className="h-4 w-40 rounded bg-blue-50" />
      </div>
    );
  }

  if (!reviews.length) {
    return (
      <div className="mx-auto max-w-3xl rounded-card border border-blue-200 bg-white p-8 text-center shadow-card">
        <div className="flex justify-center">
          <ReviewStars rating={5} />
        </div>
        <p className="mt-4 font-heading text-xl font-semibold text-slate-900">
          Verified Client Reviews Appear Here
        </p>
        <p className="mt-2 text-sm text-slate-600">
          Once a Loga ML project reaches completion and the client submits a verified rating,
          approved testimonials appear automatically in this showcase.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/book" className="btn-gold min-h-[44px]">
            Book Free Consultation
          </Link>
          <Link to="/portfolio" className="btn-gold-outline min-h-[44px]">
            Explore Portfolio
          </Link>
        </div>
      </div>
    );
  }

  const safeIndex = index % reviews.length;
  const activeReview = reviews[safeIndex];

  const handlePrev = () => setIndex((prev) => (prev - 1 + reviews.length) % reviews.length);
  const handleNext = () => setIndex((prev) => (prev + 1) % reviews.length);

  return (
    <div className="mx-auto max-w-3xl">
      <ReviewCard review={activeReview} />

      {reviews.length > 1 && (
        <div className="mt-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous testimonial"
            className="flex h-11 w-11 items-center justify-center rounded-btn border border-blue-200 bg-white text-blue-600 hover:border-blue-500 hover:bg-blue-50"
          >
            <ChevronLeft size={20} />
          </button>

          <div className="flex items-center gap-2" role="tablist" aria-label="Testimonial slides">
            {reviews.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`Show testimonial ${idx + 1}`}
                onClick={() => setIndex(idx)}
                className={`h-2.5 rounded-full transition-all ${
                  idx === safeIndex ? 'w-7 bg-blue-600' : 'w-2.5 bg-blue-200 hover:bg-blue-400'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next testimonial"
            className="flex h-11 w-11 items-center justify-center rounded-btn border border-blue-200 bg-white text-blue-600 hover:border-blue-500 hover:bg-blue-50"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
