import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import ServiceIcon from '../../ui/ServiceIcon';

const ICON_OPTIONS = [
  'Monitor',
  'Palette',
  'ShoppingCart',
  'CalendarCheck',
  'Code',
  'Smartphone',
  'Search',
  'Wrench',
  'Server',
  'Workflow',
  'Sparkles',
  'ShieldCheck',
  'Activity',
  'Zap',
];

export default function IconPicker({ label = 'Icon', value, onChange }) {
  const [filter, setFilter] = useState('');

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? ICON_OPTIONS.filter((n) => n.toLowerCase().includes(q)) : ICON_OPTIONS;
  }, [filter]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
          <ServiceIcon name={value || 'Sparkles'} size={15} />
          <span>{value || 'Sparkles'}</span>
        </span>
      </div>
      <div className="relative">
        <Search
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search icon..."
          className="min-h-[36px] w-full rounded-btn border border-blue-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
        />
      </div>
      <div className="grid grid-cols-7 gap-1.5 rounded-xl border border-blue-100 bg-blue-50/40 p-2">
        {filtered.map((name) => {
          const active = value === name;
          return (
            <button
              key={name}
              type="button"
              onClick={() => onChange(name)}
              title={name}
              className={`flex h-9 items-center justify-center rounded-lg border transition-colors ${
                active
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-transparent bg-white text-slate-700 hover:border-blue-300'
              }`}
            >
              <ServiceIcon name={name} size={16} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
