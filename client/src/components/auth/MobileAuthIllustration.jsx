export function GoogleLogoIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.44a5.51 5.51 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.57-5.15 3.57-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.87-3.01c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.62H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.87 8.87 4.76 12 4.76Z"
      />
    </svg>
  );
}

export default function MobileAuthIllustration({ className = 'w-56 h-56', blobBg = '#FFFFFF' }) {
  return (
    <svg
      viewBox="0 0 300 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Organic backdrop blob */}
      <path
        d="M48 135C44 82 95 45 150 48C210 51 258 88 254 145C250 198 195 228 138 222C82 216 52 184 48 135Z"
        fill={blobBg}
      />

      {/* Drone at top */}
      <g stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <line x1="150" y1="30" x2="210" y2="20" />
        <line x1="158" y1="22" x2="204" y2="34" />
        <line x1="142" y1="28" x2="162" y2="28" />
        <line x1="198" y1="18" x2="220" y2="18" />
        <rect x="172" y="25" width="22" height="10" rx="4" fill="#3B82F6" />
        <rect x="177" y="42" width="12" height="15" rx="2" fill="#FFFFFF" />
        <line x1="183" y1="35" x2="183" y2="42" />
      </g>

      {/* Checklist ticks in center */}
      <g stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="138,110 144,116 156,102" />
        <polyline points="138,132 144,138 156,124" />
        <polyline points="138,154 144,160 156,146" />
        <line x1="162" y1="108" x2="168" y2="108" />
        <line x1="162" y1="130" x2="168" y2="130" />
        <line x1="162" y1="152" x2="168" y2="152" />
      </g>

      {/* Floating Robot on left */}
      <g stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <line x1="90" y1="68" x2="90" y2="80" />
        <circle cx="90" cy="65" r="3" fill="#2563EB" />
        <ellipse cx="90" cy="94" rx="18" ry="15" fill="#60A5FA" />
        <rect x="80" y="88" width="20" height="10" rx="5" fill="#FFFFFF" />
        <circle cx="86" cy="93" r="1.5" fill="#0F172A" />
        <circle cx="94" cy="93" r="1.5" fill="#0F172A" />
        <path d="M72 114C72 110 108 110 108 114L104 166C104 180 76 180 76 166Z" fill="#2563EB" />
        <path d="M74 114L86 144L106 144L108 114Z" fill="#FFFFFF" />
        <path d="M106 126L128 118" />
        <circle cx="131" cy="117" r="2.5" fill="#2563EB" />
      </g>

      {/* Person / Builder on right */}
      <g stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="204" cy="92" r="12" fill="#DBEAFE" />
        <path d="M196 86C200 76 216 78 220 88C214 88 205 84 196 86Z" fill="#0F172A" />
        <path d="M192 108H218L222 146H190Z" fill="#FFFFFF" />
        <path d="M192 114L174 96" />
        <path d="M218 114L228 134L214 146" />
        <path d="M192 146H220L224 202H210L206 166L201 202H188Z" fill="#2563EB" />
        <circle cx="200" cy="166" r="2" fill="#FFFFFF" stroke="none" />
        <circle cx="214" cy="182" r="2" fill="#FFFFFF" stroke="none" />
        <path d="M180 144H212V208" />
        <path d="M180 144V208" />
        <circle cx="180" cy="212" r="4" fill="#60A5FA" />
        <circle cx="212" cy="212" r="4" fill="#60A5FA" />
      </g>
    </svg>
  );
}
