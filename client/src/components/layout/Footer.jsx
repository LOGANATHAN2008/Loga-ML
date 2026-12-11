import { Github, Globe, Instagram, Linkedin, Mail, MapPin, Smartphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConsent } from '../../context/ConsentContext';
import { useSettings } from '../../context/SettingsContext';
import { usePwaInstall } from '../../hooks/usePwaInstall';
import { CircleBrandEmblem } from '../ui/BrandLogo';

const LEGAL_LINKS = [
  { label: 'Privacy Policy', to: '/privacy-policy' },
  { label: 'Terms of Service', to: '/terms-of-service' },
  { label: 'Cookie Policy', to: '/cookie-policy' },
  { label: 'Refund & Cancellation Policy', to: '/refund-policy' },
];

const SITEMAP_LINK = { label: 'Sitemap', to: '/sitemap' };
const BOTTOM_LEGAL_LINKS = [...LEGAL_LINKS, SITEMAP_LINK];

export default function Footer() {
  const year = new Date().getFullYear();
  const { openSettings } = useConsent();
  const { isInstalled, triggerInstall } = usePwaInstall();
  const site = useSettings('site');
  const nav = useSettings('navigation');

  const brand = site?.brand || 'Loga ML';
  const owner = site?.owner || 'Loganathan M';
  const tagline = site?.tagline || 'Premium websites for growing businesses';
  const location = site?.contact?.address || 'Bengaluru, Karnataka, India';
  const email = site?.contact?.email || 'support@loganathanm.in';
  const whatsappRaw = (site?.contact?.whatsapp || '917010123479').replace(/\D/g, '');
  const waUrl = `https://wa.me/${whatsappRaw.length === 10 ? `91${whatsappRaw}` : whatsappRaw}?text=${encodeURIComponent(
    `Hi ${owner}, I visited ${brand} and would like to discuss a website project.`
  )}`;

  const footerCfg = nav?.footer || {};
  const columns = Array.isArray(footerCfg.columns) ? footerCfg.columns : [];
  const showSocials = footerCfg.showSocials !== false;
  const bottomTemplate =
    footerCfg.bottomText || '© {year} {brand} by {owner}. All rights reserved.';
  const copyrightLine = bottomTemplate
    .replace(/\{year\}/g, String(year))
    .replace(/\{brand\}/g, brand)
    .replace(/\{owner\}/g, owner);

  const legalLinkClass =
    'inline-block text-[15px] text-slate-600 transition-all duration-200 hover:translate-x-1 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded';

  return (
    <footer className="bg-gradient-to-b from-white via-blue-50/50 to-blue-50">
      <div className="container-luxury py-12">
        {/* Centered Circular Logo Emblem */}
        <div className="mb-10 flex flex-col items-center text-center">
          <Link
            to="/"
            aria-label={`${brand} home`}
            className="rounded-full focus-visible:outline-blue-600"
          >
            <CircleBrandEmblem className="h-36 w-36 transition-transform duration-200 hover:scale-105" />
          </Link>
          <p className="mt-4 font-heading text-xl font-bold text-slate-900">{brand}</p>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            {tagline} • by {owner}
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin size={14} className="text-blue-600 shrink-0" aria-hidden="true" />
            <span>{location}</span>
          </p>
        </div>

        <div className="mx-auto max-w-5xl grid gap-8 md:grid-cols-4 pt-4 text-center md:text-left">
          {columns.map((col) => (
            <div key={col.title}>
              <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-blue-700 mb-3">
                {col.title}
              </h2>
              <ul className="space-y-2 text-sm">
                {(col.links || []).map((lnk) => (
                  <li key={`${col.title}-${lnk.label}`}>
                    {/^https?:\/\//i.test(lnk.to || '') || lnk.external ? (
                      <a
                        href={lnk.to || lnk.external}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-600 hover:text-blue-600"
                      >
                        {lnk.label}
                      </a>
                    ) : (
                      <Link
                        to={lnk.to || '/'}
                        onClick={() => window.scrollTo(0, 0)}
                        className="text-slate-600 hover:text-blue-600"
                      >
                        {lnk.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-blue-700 mb-3">
              Connect
            </h2>
            <div className="space-y-2 text-sm text-slate-600 mb-4 flex flex-col items-center md:items-start">
              <a href={`mailto:${email}`} className="flex items-center gap-2 hover:text-blue-600">
                <Mail size={15} className="text-blue-600 shrink-0" aria-hidden="true" />
                <span>{email}</span>
              </a>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-medium text-blue-600 hover:underline"
              >
                <span>WhatsApp Direct Chat</span>
              </a>
              {!isInstalled && (
                <button
                  type="button"
                  onClick={triggerInstall}
                  className="inline-flex items-center gap-1.5 rounded-btn border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:border-blue-500 hover:bg-blue-50"
                >
                  <Smartphone size={14} aria-hidden="true" />
                  <span>Install app</span>
                </button>
              )}
            </div>

            {showSocials && (
              <div className="flex items-center justify-center md:justify-start gap-2.5">
                {site?.socials?.website && (
                  <a
                    href={site.socials.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Personal website"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-200 bg-white text-blue-600 hover:border-blue-500 hover:bg-blue-50"
                  >
                    <Globe size={18} />
                  </a>
                )}
                {site?.socials?.github && (
                  <a
                    href={site.socials.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub profile"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-200 bg-white text-blue-600 hover:border-blue-500 hover:bg-blue-50"
                  >
                    <Github size={18} />
                  </a>
                )}
                {site?.socials?.linkedin && site.socials.linkedin !== 'TODO' && (
                  <a
                    href={site.socials.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn profile"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-200 bg-white text-blue-600 hover:border-blue-500 hover:bg-blue-50"
                  >
                    <Linkedin size={18} />
                  </a>
                )}
                {site?.socials?.instagram && site.socials.instagram !== 'TODO' && (
                  <a
                    href={site.socials.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram profile"
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-200 bg-white text-blue-600 hover:border-blue-500 hover:bg-blue-50"
                  >
                    <Instagram size={18} />
                  </a>
                )}
              </div>
            )}
          </div>

          <div>
            <h2 className="font-heading text-sm font-bold uppercase tracking-[0.15em] text-blue-700 mb-4">
              Legal
            </h2>
            <ul className="space-y-4">
              {LEGAL_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={() => window.scrollTo(0, 0)}
                    className={legalLinkClass}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={openSettings}
                  className={legalLinkClass}
                >
                  Cookie Settings
                </button>
              </li>
              <li>
                <Link
                  to={SITEMAP_LINK.to}
                  onClick={() => window.scrollTo(0, 0)}
                  className={legalLinkClass}
                >
                  {SITEMAP_LINK.label}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 pt-6 pb-8 sm:pb-0 sm:pr-32 text-xs text-slate-500 sm:flex-row">
          <p>{copyrightLine}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 md:hidden">
            {BOTTOM_LEGAL_LINKS.map((item, idx) => (
              <span key={item.to} className="inline-flex items-center gap-2">
                {idx > 0 && <span aria-hidden="true">·</span>}
                <Link
                  to={item.to}
                  onClick={() => window.scrollTo(0, 0)}
                  className="hover:text-blue-600"
                >
                  {item.label}
                </Link>
              </span>
            ))}
          </div>
          <p className="hidden md:block">{site?.education || 'BCA (AI), Dayananda Sagar University'}</p>
        </div>
      </div>
    </footer>
  );
}
