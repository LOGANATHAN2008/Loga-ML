export default function FormBuilder({ fields = [], values = {}, onChange }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const val = values[field.name] ?? '';
        const spanClass = field.fullWidth ? 'sm:col-span-2' : '';

        if (field.type === 'checkbox') {
          return (
            <label
              key={field.name}
              className={`flex cursor-pointer items-center justify-between rounded-xl border border-blue-200 bg-slate-50/70 p-3.5 ${spanClass}`}
            >
              <div>
                <span className="block text-xs font-semibold text-slate-900">{field.label}</span>
                {field.help && <span className="block text-[11px] text-slate-500">{field.help}</span>}
              </div>
              <input
                type="checkbox"
                checked={Boolean(val)}
                onChange={(e) => onChange(field.name, e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
            </label>
          );
        }

        if (field.type === 'select') {
          return (
            <div key={field.name} className={spanClass}>
              <label className="mb-1 block text-xs font-medium text-slate-700">{field.label}</label>
              <select
                value={val}
                onChange={(e) => onChange(field.name, e.target.value)}
                className="min-h-[42px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              >
                {(field.options || []).map((opt) => (
                  <option key={opt.value ?? opt} value={opt.value ?? opt}>
                    {opt.label ?? opt}
                  </option>
                ))}
              </select>
            </div>
          );
        }

        if (field.type === 'textarea') {
          return (
            <div key={field.name} className={spanClass}>
              <label className="mb-1 block text-xs font-medium text-slate-700">{field.label}</label>
              <textarea
                rows={field.rows || 3}
                value={val}
                placeholder={field.placeholder}
                onChange={(e) => onChange(field.name, e.target.value)}
                className="w-full rounded-btn border border-blue-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
          );
        }

        return (
          <div key={field.name} className={spanClass}>
            <label className="mb-1 block text-xs font-medium text-slate-700">{field.label}</label>
            <input
              type={field.type || 'text'}
              value={val}
              placeholder={field.placeholder}
              onChange={(e) => onChange(field.name, e.target.value)}
              className="min-h-[42px] w-full rounded-btn border border-blue-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>
        );
      })}
    </div>
  );
}
