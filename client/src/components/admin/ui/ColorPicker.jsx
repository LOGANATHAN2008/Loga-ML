function getLuminance(hex) {
  const clean = (hex || '#ffffff').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return 0.5;
  const rgb = [
    parseInt(full.slice(0, 2), 16) / 255,
    parseInt(full.slice(2, 4), 16) / 255,
    parseInt(full.slice(4, 6), 16) / 255,
  ].map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

export function getContrastRatio(hexA, hexB) {
  const l1 = getLuminance(hexA);
  const l2 = getLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export default function ColorPicker({ label, value, onChange, contrastAgainst = '' }) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : '#2563EB';
  const ratio = contrastAgainst ? getContrastRatio(safeHex, contrastAgainst) : null;
  const lowContrast = ratio !== null && ratio < 4.5;

  return (
    <div className="space-y-1">
      {label && <label className="block text-xs font-medium text-slate-700">{label}</label>}
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          aria-label={label || 'Color swatch'}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-blue-200 bg-white p-1"
        />
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#2563EB"
          className="h-10 w-full rounded-btn border border-blue-200 bg-slate-50 px-3 font-mono text-xs uppercase text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
        />
      </div>
      {lowContrast && (
        <p className="text-[11px] font-medium text-amber-700">
          Contrast {ratio.toFixed(2)}:1 (below WCAG AA 4.5:1)
        </p>
      )}
    </div>
  );
}
