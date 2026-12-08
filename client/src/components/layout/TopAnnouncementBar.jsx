import { X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useActiveFestival, useSettings } from '../../context/SettingsContext';

export default function TopAnnouncementBar({ previewOverride = null }) {
  const storedAnnouncement = useSettings('announcement');
  const features = useSettings('features');
  const site = useSettings('site');
  const activeFestival = useActiveFestival();
  const [dismissed, setDismissed] = useState(false);

  const announcement = previewOverride || storedAnnouncement;

  if (
    !previewOverride &&
    (dismissed || features?.announcementBar === false || announcement?.enabled === false)
  ) {
    return null;
  }

  if (previewOverride && announcement?.enabled === false) {
    return null;
  }

  const now = Date.now();
  if (!previewOverride) {
    if (announcement?.startsAt && new Date(announcement.startsAt).getTime() > now) return null;
    if (announcement?.endsAt && new Date(announcement.endsAt).getTime() < now) return null;
  }

  const owner = site?.owner || 'Loganathan M';
  const waRaw = (site?.contact?.whatsapp || '917010123479').replace(/\D/g, '');
  const waUrl = `https://wa.me/${waRaw.length === 10 ? `91${waRaw}` : waRaw}`;
  const linkedinUrl = site?.socials?.linkedin || 'https://www.linkedin.com/in/loganathanm-in';

  const resolveTokens = (str = '') =>
    String(str)
      .replace(/\{\{owner\}\}/g, owner)
      .replace(/\{\{whatsapp\}\}/g, waUrl)
      .replace(/\{\{linkedin\}\}/g, linkedinUrl);

  const configuredItems =
    Array.isArray(announcement?.items) && announcement.items.length > 0
      ? announcement.items.map((item, idx) => {
          const isPrimary = idx === 0 && announcement?.text;
          const rawText = isPrimary ? announcement.text : item.text;
          const rawEmoji = isPrimary ? announcement.emoji || item.emoji || '✨' : item.emoji || '✨';
          const rawCta = isPrimary ? announcement.buttonText || item.cta || '' : item.cta || '';
          const rawTo = resolveTokens(isPrimary ? announcement.link || item.to || '' : item.to || '');
          const isExternal = /^https?:\/\//i.test(rawTo);
          return {
            id: item.id || `item-${idx}`,
            emoji: rawEmoji,
            text: resolveTokens(rawText),
            cta: rawCta,
            to: isExternal ? '' : rawTo,
            external: isExternal ? rawTo : '',
          };
        })
      : [
          {
            id: 'primary-promo',
            emoji: announcement?.emoji || '✨',
            text: resolveTokens(
              announcement?.text || 'Website Packages starting from ₹599 • Apply WELCOME10 for 10% off!'
            ),
            cta: announcement?.buttonText || (announcement?.link ? 'Explore →' : ''),
            to: announcement?.link && !/^https?:\/\//i.test(announcement.link) ? announcement.link : '',
            external:
              announcement?.link && /^https?:\/\//i.test(announcement.link) ? announcement.link : '',
          },
        ];

  const baseItems = configuredItems.filter((item) => item.text);
  const festivalItem =
    !previewOverride && activeFestival?.announcementText
      ? [
          {
            id: `fest-${activeFestival.id}`,
            emoji: activeFestival.emoji || '🎉',
            text: activeFestival.announcementText,
            cta: 'View Packages →',
            to: '/packages',
            external: '',
          },
        ]
      : [];
  const items = [...festivalItem, ...baseItems];
  if (items.length === 0) return null;

  const separator = announcement?.separator || '✦';
  const speedSeconds = Math.max(8, Math.min(120, Number(announcement?.speedSeconds || 38)));
  const directionClass =
    announcement?.direction === 'right' ? 'animate-marquee-reverse' : 'animate-marquee';
  const textColor =
    (!previewOverride && activeFestival?.bannerText) || announcement?.textColor || '#FFFFFF';
  const fontSize = announcement?.fontSize || '12px';

  const resolvedBannerBg = !previewOverride && activeFestival?.bannerBg ? activeFestival.bannerBg : '';
  const useCustomBg = Boolean(
    resolvedBannerBg || (announcement?.bgColor && announcement.bgColor.toUpperCase() !== '#1D4ED8')
  );

  const renderGroup = (hiddenDuplicate = false) => (
    <div
      className="flex shrink-0 items-center"
      aria-hidden={hiddenDuplicate ? 'true' : undefined}
    >
      {items.map((item) => (
        <div
          key={`${hiddenDuplicate ? 'dup-' : ''}${item.id}`}
          className="flex items-center whitespace-nowrap"
        >
          <span className="mx-5 text-[11px] opacity-80" aria-hidden="true">
            {separator}
          </span>
          <span
            className="inline-flex items-center gap-1.5 font-medium"
            style={{ color: textColor, fontSize }}
          >
            {item.emoji && <span aria-hidden="true">{item.emoji}</span>}
            <span>{item.text}</span>
            {item.external ? (
              <a
                href={item.external}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={hiddenDuplicate ? -1 : undefined}
                style={{ color: textColor }}
                className="ml-1 font-semibold underline decoration-current/80 underline-offset-2 transition-opacity hover:opacity-80"
              >
                {item.cta}
              </a>
            ) : item.to ? (
              <Link
                to={item.to}
                tabIndex={hiddenDuplicate ? -1 : undefined}
                style={{ color: textColor }}
                className="ml-1 font-semibold underline decoration-current/80 underline-offset-2 transition-opacity hover:opacity-80"
              >
                {item.cta}
              </Link>
            ) : null}
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <div
      role="region"
      aria-label="Live announcements"
      style={{
        ...(useCustomBg ? { backgroundColor: resolvedBannerBg || announcement.bgColor } : {}),
        color: textColor,
        '--marquee-duration': `${speedSeconds}s`,
      }}
      className={`relative overflow-hidden ${
        useCustomBg ? '' : 'bg-gradient-to-r from-blue-700 via-blue-600 to-blue-700'
      }`}
    >
      <div className={`${directionClass} flex items-center py-2 pr-8`}>
        {renderGroup(false)}
        {renderGroup(true)}
      </div>

      {announcement?.dismissible && !previewOverride && (
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          style={{ color: textColor }}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 opacity-80 hover:bg-black/15 hover:opacity-100"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
