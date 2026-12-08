import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

export default function FaqAccordion({ faqs = [], headingAs: HeadingTag = 'h3' }) {
  const [openId, setOpenId] = useState(faqs[0]?.id ?? null);

  return (
    <div className="space-y-4">
      {faqs.map((faq) => {
        const isOpen = openId === faq.id;
        const panelId = `faq-panel-${faq.id}`;
        const buttonId = `faq-btn-${faq.id}`;

        return (
          <div
            key={faq.id}
            className="rounded-card border border-blue-200 bg-white shadow-card transition-colors hover:border-blue-500"
          >
            <HeadingTag>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="flex min-h-[56px] w-full items-center justify-between gap-4 px-6 py-4 text-left font-heading text-base font-semibold text-slate-900"
              >
                <span>{faq.question}</span>
                <ChevronDown
                  size={20}
                  className={`shrink-0 text-blue-600 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
            </HeadingTag>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="border-t border-blue-100 px-6 py-4 text-sm leading-relaxed text-slate-600"
            >
              {faq.answer}
            </div>
          </div>
        );
      })}
    </div>
  );
}
