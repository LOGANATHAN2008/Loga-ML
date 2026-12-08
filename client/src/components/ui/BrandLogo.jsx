import { useId } from 'react';
import { useSettings, useSettingsMeta } from '../../context/SettingsContext';

export function BrandMark({ className = 'h-10 w-10' }) {
  const uid = useId().replace(/:/g, '');
  const gradL = `ln-l-${uid}`;
  const gradDiag = `ln-d-${uid}`;
  const gradRight = `ln-r-${uid}`;

  return (
    <svg
      viewBox="0 0 116 108"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradL} x1="16" y1="14" x2="72" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00C6FF" />
          <stop offset="100%" stopColor="#0052FF" />
        </linearGradient>
        <linearGradient id={gradDiag} x1="40" y1="22" x2="96" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00BFFF" />
          <stop offset="100%" stopColor="#004CE6" />
        </linearGradient>
        <linearGradient id={gradRight} x1="80" y1="16" x2="96" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DCE7F7" />
        </linearGradient>
      </defs>

      <path
        d="M80 28 L96 15 V86 C96 90 91 93 87 90 L80 82 Z"
        fill={`url(#${gradRight})`}
        stroke="#94A3B8"
        strokeWidth="1"
        strokeLinejoin="round"
      />

      <path
        d="M16 25 L31 14 V70 C31 74 34 76 38 76 H66 L76 92 H28 C20 92 16 87 16 79 V25 Z"
        fill={`url(#${gradL})`}
      />

      <path
        d="M42 23 C45 20 51 20 55 24 L94 64 C96 66 96 70 96 74 V86 L43 35 C39 31 39 26 42 23 Z"
        fill={`url(#${gradDiag})`}
      />

      <g stroke="#00B8FF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="42,46 35,53 42,60" />
        <line x1="51" y1="44" x2="46" y2="62" />
        <polyline points="55,46 62,53 55,60" />
      </g>
    </svg>
  );
}

export function CircleBrandEmblem({ className = 'h-36 w-36' }) {
  const site = useSettings('site');
  const subtitle = site?.logoSubtitle || 'WEB DEVELOPER';
  const websiteHost = (site?.socials?.website || site?.siteUrl || 'loganathanm.in').replace(
    /^https?:\/\//,
    ''
  );
  return (
    <div
      className={`${className} rounded-full overflow-hidden border-[3px] border-blue-500/80 bg-[#071022] shadow-[0_12px_32px_rgba(37,99,235,0.22)] flex flex-col items-center justify-center p-4 select-none`}
    >
      <BrandMark className="h-14 w-14" />
      <span className="mt-1.5 font-heading text-[12px] font-bold tracking-tight text-white leading-none">
        {websiteHost}
      </span>
      <span className="mt-1.5 flex items-center gap-1.5 text-[6.5px] font-semibold tracking-[0.2em] text-blue-200">
        <span className="h-px w-2.5 bg-blue-400" />
        <span>{subtitle}</span>
        <span className="h-px w-2.5 bg-blue-400" />
      </span>
    </div>
  );
}

export default function BrandLogo({ showWordmark = true, subtitle, size = 'md' }) {
  const site = useSettings('site');
  const { isDarkEffective } = useSettingsMeta();
  const customLogoUrl = isDarkEffective
    ? site?.logoDark || site?.logoLight
    : site?.logoLight || site?.logoDark;

  const markSize = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  const titleSize = size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-base';
  const resolvedBrand = site?.brand || 'Loga ML';
  const resolvedSub = subtitle !== undefined ? subtitle : site?.logoSubtitle ?? 'WEB DEVELOPER';
  const brandWords = resolvedBrand.split(/\s+/);
  const firstPart = brandWords.length > 1 ? brandWords.slice(0, -1).join(' ') : resolvedBrand;
  const lastWord = brandWords.length > 1 ? brandWords[brandWords.length - 1] : '';

  return (
    <span className="inline-flex items-center gap-2.5">
      {customLogoUrl ? (
        <img
          src={customLogoUrl}
          alt={`${resolvedBrand} logo`}
          className={`${markSize} rounded-lg object-contain shrink-0`}
        />
      ) : (
        <BrandMark className={`${markSize} shrink-0`} />
      )}
      {showWordmark && (
        <span className="flex flex-col leading-tight">
          <span className={`font-heading ${titleSize} font-bold tracking-tight text-slate-900`}>
            {firstPart}
            {lastWord ? (
              <>
                {' '}
                <span className="text-blue-600">{lastWord}</span>
              </>
            ) : null}
          </span>
          {resolvedSub && (
            <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">
              {resolvedSub}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
