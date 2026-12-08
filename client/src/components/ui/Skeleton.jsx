export function ServiceCardSkeleton() {
  return (
    <div className="rounded-card border border-blue-100 bg-white p-6 shadow-card animate-pulse">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="h-5 w-7 rounded bg-blue-50" />
          <div className="h-7 w-7 rounded bg-blue-50" />
        </div>
        <div className="h-5 w-16 rounded-full bg-blue-50" />
      </div>
      <div className="h-5 w-3/5 rounded bg-blue-50 mb-3" />
      <div className="h-4 w-full rounded bg-slate-100 mb-2" />
      <div className="h-4 w-4/5 rounded bg-slate-100" />
    </div>
  );
}

export function PackageCardSkeleton() {
  return (
    <div className="rounded-card border border-blue-100 bg-white p-7 shadow-card animate-pulse flex flex-col justify-between h-96">
      <div>
        <div className="h-6 w-28 rounded bg-blue-50 mb-3" />
        <div className="h-9 w-36 rounded bg-blue-50 mb-6" />
        <div className="space-y-3">
          <div className="h-4 w-full rounded bg-slate-100" />
          <div className="h-4 w-5/6 rounded bg-slate-100" />
          <div className="h-4 w-4/5 rounded bg-slate-100" />
          <div className="h-4 w-3/4 rounded bg-slate-100" />
        </div>
      </div>
      <div className="h-11 w-full rounded-btn bg-blue-50 mt-6" />
    </div>
  );
}

export function FaqSkeleton() {
  return (
    <div className="rounded-card border border-blue-100 bg-white p-5 animate-pulse">
      <div className="h-5 w-3/4 rounded bg-blue-50" />
    </div>
  );
}

export function EmptyState({ icon, title, description, action = null }) {
  return (
    <div className="rounded-card border border-blue-200 bg-white p-8 text-center shadow-card">
      {icon && (
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50">
          {icon}
        </div>
      )}
      <h3 className="font-heading text-lg font-semibold text-slate-900 mb-2">{title}</h3>
      {description && <p className="mx-auto max-w-md text-sm text-slate-600 mb-5">{description}</p>}
      {action}
    </div>
  );
}
