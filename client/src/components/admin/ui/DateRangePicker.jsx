export default function DateRangePicker({ fromDate = '', toDate = '', onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <label className="inline-flex items-center gap-1.5 text-slate-600">
        <span>From</span>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => onChange({ fromDate: e.target.value, toDate })}
          className="min-h-[36px] rounded-btn border border-blue-200 bg-white px-2.5 text-xs text-slate-900"
        />
      </label>
      <label className="inline-flex items-center gap-1.5 text-slate-600">
        <span>To</span>
        <input
          type="date"
          value={toDate}
          onChange={(e) => onChange({ fromDate, toDate: e.target.value })}
          className="min-h-[36px] rounded-btn border border-blue-200 bg-white px-2.5 text-xs text-slate-900"
        />
      </label>
    </div>
  );
}
