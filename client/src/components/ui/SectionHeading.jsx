export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'center',
  action = null,
  as: HeadingTag = 'h2',
}) {
  const isCentered = align === 'center';

  return (
    <div
      className={`mb-8 md:mb-10 flex flex-col gap-3 ${
        isCentered
          ? 'items-center text-center mx-auto max-w-2xl'
          : 'md:flex-row md:items-end md:justify-between'
      }`}
    >
      <div className={isCentered ? 'space-y-3' : 'max-w-2xl space-y-3'}>
        {eyebrow && (
          <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700">
            {eyebrow}
          </span>
        )}
        <HeadingTag className="font-heading text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {title}
        </HeadingTag>
        {description && <p className="text-base text-slate-600 leading-relaxed">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
