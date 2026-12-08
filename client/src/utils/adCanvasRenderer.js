import { drawQrOnCanvas } from './qrCanvas';

export const AD_FORMATS = [
  { id: 'ig-story', label: 'Instagram Story', ratio: '9:16', width: 1080, height: 1920 },
  { id: 'ig-post', label: 'Instagram Square Post', ratio: '1:1', width: 1080, height: 1080 },
  { id: 'ig-portrait', label: 'Instagram Portrait', ratio: '4:5', width: 1080, height: 1350 },
  { id: 'wa-status', label: 'WhatsApp Status', ratio: '9:16', width: 1080, height: 1920 },
  { id: 'fb-story', label: 'Facebook Story', ratio: '9:16', width: 1080, height: 1920 },
  { id: 'linkedin', label: 'LinkedIn Graphic', ratio: '1.91:1', width: 1200, height: 627 },
];

export const AD_CAMPAIGNS = [
  { id: 'festival', label: 'Active Festival Offer' },
  { id: 'package', label: 'Package Promotion' },
  { id: 'consultation', label: 'Free Google Meet Call' },
  { id: 'launch', label: 'Grand Launch / Brand Story' },
];

export function buildAdCopyAndHashtags({
  brand = 'Loga ML',
  owner = 'Loganathan M',
  language = 'en',
  festival = null,
  pkg = null,
  discountLabel = '',
  couponCode = '',
  siteUrl = 'https://book.loganathanm.in',
}) {
  const pkgName = pkg?.name || 'Business Website';
  const rawPrice = Number(pkg?.priceInr || 599);

  if (language === 'ta') {
    const festLine = festival
      ? `${festival.emoji} ${festival.name} சிறப்பு சலுகை!`
      : '🚀 உங்கள் தொழிலுக்கான பிரீமியம் இணையதளம்!';
    const caption = [
      festLine,
      `${pkgName} பேக்கேஜ் இப்போது ₹${rawPrice.toLocaleString('en-IN')} முதல்!`,
      discountLabel ? `🎁 சலுகை: ${discountLabel}` : '',
      couponCode ? `🎟️ Promo Code: ${couponCode}` : '',
      `📞 இலவச ஆலோசனை & புக்கிங்: ${siteUrl}`,
      `— ${owner} | ${brand}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const hashtags = [
      '#LogaML',
      '#WebDeveloperTamil',
      '#BusinessWebsiteIndia',
      festival ? `#${festival.name.replace(/[^a-zA-Z0-9]/g, '')}` : '#DigitalBusiness',
      '#ChennaiBusiness',
      '#CoimbatoreBusiness',
      '#SmallBusinessIndia',
      '#WebsiteDesign',
    ].join(' ');

    return { caption, hashtags, fullPost: `${caption}\n\n${hashtags}` };
  }

  const headline = festival
    ? `${festival.emoji} ${festival.name} Website Offer — ${brand}!`
    : `🚀 Launch Your High-Converting ${pkgName}!`;

  const caption = [
    headline,
    `Get our ${pkgName} built with modern UI, fast delivery, and live 5-stage tracking starting at ₹${rawPrice.toLocaleString('en-IN')}.`,
    discountLabel ? `🔥 Offer: ${discountLabel}` : '',
    couponCode ? `🎟️ Apply Code: ${couponCode}` : '',
    `Book your free Google Meet consultation today 👉 ${siteUrl}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const hashtags = [
    '#LogaML',
    '#WebDesignIndia',
    '#SmallBusinessWebsite',
    '#ReactDeveloper',
    festival ? `#${festival.name.replace(/[^a-zA-Z0-9]/g, '')}Offer` : '#WebsiteLaunch',
    '#RazorpayIntegration',
    '#BengaluruTech',
    '#FreelanceWebDeveloper',
  ].join(' ');

  return { caption, hashtags, fullPost: `${caption}\n\n${hashtags}` };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth, maxLines = 4) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function loadSafeImage(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function drawLogaBrandBadge(ctx, cx, cy, radius, primaryHex) {
  ctx.save();
  // Dark luxury rounded icon square
  const box = radius * 2;
  drawRoundedRect(ctx, cx - radius, cy - radius, box, box, radius * 0.45);
  ctx.fillStyle = '#071022';
  ctx.fill();
  ctx.lineWidth = Math.max(2, radius * 0.08);
  ctx.strokeStyle = primaryHex;
  ctx.stroke();

  // Inner hexagon geometric brand emblem
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    const px = cx + Math.cos(angle) * radius * 0.62;
    const py = cy + Math.sin(angle) * radius * 0.62;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = Math.max(2.5, radius * 0.11);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(radius * 0.56)}px Sora, Inter, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ML', cx, cy + 1);
  ctx.restore();
}

export async function renderAdToCanvas(canvas, options) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const format = AD_FORMATS.find((f) => f.id === options.formatId) || AD_FORMATS[0];
  const w = format.width;
  const h = format.height;
  canvas.width = w;
  canvas.height = h;

  const isWide = w > h;
  const variation = Number(options.variation || 0) % 3;
  const primary = options.primaryColor || '#2563EB';
  const secondary = options.secondaryColor || '#0F172A';
  const textColor = options.textColor || '#FFFFFF';
  const fontStack =
    options.language === 'ta'
      ? "'Noto Sans Tamil', Sora, Inter, sans-serif"
      : 'Sora, Inter, sans-serif';

  // 1. Base Gradient Background
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  if (variation === 1) {
    bgGrad.addColorStop(0, primary);
    bgGrad.addColorStop(0.55, secondary);
    bgGrad.addColorStop(1, '#070B18');
  } else if (variation === 2) {
    bgGrad.addColorStop(0, '#070B18');
    bgGrad.addColorStop(0.5, secondary);
    bgGrad.addColorStop(1, primary);
  } else {
    bgGrad.addColorStop(0, secondary);
    bgGrad.addColorStop(0.6, '#0F172A');
    bgGrad.addColorStop(1, primary);
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Optional Uploaded Background Image (subtle cover blend)
  const bgImg = await loadSafeImage(options.customBgUrl);
  if (bgImg) {
    ctx.save();
    ctx.globalAlpha = 0.28;
    const scale = Math.max(w / bgImg.width, h / bgImg.height);
    const dw = bgImg.width * scale;
    const dh = bgImg.height * scale;
    ctx.drawImage(bgImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.restore();
  }

  // 3. Ambient Glowing Orbs & Decorative Patterns
  const drawGlow = (gx, gy, gr, color, alpha) => {
    ctx.save();
    const rad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    rad.addColorStop(0, color);
    rad.addColorStop(1, 'transparent');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = rad;
    ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
    ctx.restore();
  };
  drawGlow(w * 0.85, h * 0.15, w * 0.55, primary, 0.45);
  drawGlow(w * 0.15, h * 0.85, w * 0.5, '#38BDF8', 0.25);

  // Subtle decorative border frame for Luxury variation
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = variation === 2 ? 4 : 2;
  drawRoundedRect(ctx, 28, 28, w - 56, h - 56, 36);
  ctx.stroke();
  ctx.restore();

  // Floating festival emoji accents if festival selected
  if (options.festivalEmoji) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.font = `${Math.round(Math.min(w, h) * 0.08)}px sans-serif`;
    ctx.textAlign = 'center';
    const spots = [
      [w * 0.88, h * 0.12],
      [w * 0.12, h * 0.28],
      [w * 0.9, h * 0.65],
    ];
    spots.forEach(([sx, sy]) => ctx.fillText(options.festivalEmoji, sx, sy));
    ctx.restore();
  }

  const pad = isWide ? 64 : 74;

  // 4. Header Row: Brand Emblem + Brand Name + Campaign Pill
  const badgeR = isWide ? 34 : 44;
  drawLogaBrandBadge(ctx, pad + badgeR, pad + badgeR, badgeR, primary);

  ctx.save();
  ctx.fillStyle = textColor;
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${isWide ? 30 : 38}px ${fontStack}`;
  ctx.fillText(options.brandName || 'Loga ML', pad + badgeR * 2 + 22, pad + badgeR - 12);
  ctx.globalAlpha = 0.78;
  ctx.font = `600 ${isWide ? 18 : 22}px ${fontStack}`;
  ctx.fillText(options.tagline || 'book.loganathanm.in', pad + badgeR * 2 + 22, pad + badgeR + 20);
  ctx.restore();

  // Optional Badge Pill (Top-Right)
  if (options.badgeText) {
    ctx.save();
    ctx.font = `700 ${isWide ? 20 : 24}px ${fontStack}`;
    const pillText = String(options.badgeText).toUpperCase();
    const pillW = Math.min(w * 0.42, ctx.measureText(pillText).width + 48);
    const pillH = isWide ? 46 : 56;
    const px = w - pad - pillW;
    const py = pad + badgeR - pillH / 2;
    drawRoundedRect(ctx, px, py, pillW, pillH, pillH / 2);
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, px + pillW / 2, py + pillH / 2 + 1, pillW - 24);
    ctx.restore();
  }

  // 5. Main Headline & Description
  const contentTop = isWide ? 168 : h * 0.16;
  const maxTextW = isWide ? w * 0.62 : w - pad * 2;
  const headlineSize = isWide ? 48 : format.id === 'ig-post' ? 62 : 74;

  ctx.save();
  ctx.fillStyle = textColor;
  ctx.font = `800 ${headlineSize}px ${fontStack}`;
  ctx.textBaseline = 'top';
  const headlineLines = wrapTextLines(ctx, options.headline, maxTextW, isWide ? 2 : 3);
  let cursorY = contentTop;
  headlineLines.forEach((line) => {
    ctx.fillText(line, pad, cursorY);
    cursorY += headlineSize * 1.18;
  });

  cursorY += isWide ? 14 : 24;
  const subSize = isWide ? 24 : 30;
  ctx.globalAlpha = 0.88;
  ctx.font = `500 ${subSize}px ${fontStack}`;
  const subLines = wrapTextLines(ctx, options.subheadline, maxTextW, isWide ? 2 : 3);
  subLines.forEach((line) => {
    ctx.fillText(line, pad, cursorY);
    cursorY += subSize * 1.38;
  });
  ctx.restore();

  // 6. Pricing + Promo Highlight Glass Card
  const cardTop = isWide ? cursorY + 20 : Math.max(cursorY + 34, h * 0.50);
  const cardW = isWide ? w * 0.62 : w - pad * 2;
  const cardH = isWide ? h - cardTop - 52 : h * 0.23;

  ctx.save();
  drawRoundedRect(ctx, pad, cardTop, cardW, cardH, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.stroke();

  const innerPad = isWide ? 28 : 40;
  let cardCursorY = cardTop + innerPad;

  if (options.packageLabel) {
    ctx.fillStyle = '#93C5FD';
    ctx.font = `700 ${isWide ? 20 : 25}px ${fontStack}`;
    ctx.textBaseline = 'top';
    ctx.fillText(options.packageLabel.toUpperCase(), pad + innerPad, cardCursorY);
    cardCursorY += isWide ? 32 : 40;
  }

  // Price line
  if (options.priceText) {
    ctx.fillStyle = '#FDE047';
    ctx.font = `800 ${isWide ? 44 : 62}px ${fontStack}`;
    ctx.fillText(options.priceText, pad + innerPad, cardCursorY);

    if (options.originalPriceText) {
      const priceW = ctx.measureText(options.priceText).width;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = `600 ${isWide ? 24 : 32}px ${fontStack}`;
      const strikeX = pad + innerPad + priceW + 20;
      const strikeY = cardCursorY + (isWide ? 14 : 20);
      ctx.fillText(options.originalPriceText, strikeX, strikeY);
      const sw = ctx.measureText(options.originalPriceText).width;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(strikeX - 4, strikeY + (isWide ? 13 : 18));
      ctx.lineTo(strikeX + sw + 4, strikeY + (isWide ? 13 : 18));
      ctx.stroke();
      ctx.restore();
    }
    cardCursorY += isWide ? 56 : 78;
  }

  // Coupon / Promo Tag
  if (options.discountText || options.couponCode) {
    const tagStr = [options.discountText, options.couponCode ? `CODE: ${options.couponCode}` : '']
      .filter(Boolean)
      .join(' • ');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${isWide ? 20 : 26}px ${fontStack}`;
    ctx.fillText(tagStr, pad + innerPad, cardCursorY, cardW - innerPad * 2);
  }
  ctx.restore();

  // 7. Bottom CTA + Real Scannable QR Code
  const qrSize = isWide ? 180 : format.id === 'ig-post' ? 150 : 196;
  const qrBoxPad = 14;
  const qrOuter = qrSize + qrBoxPad * 2;
  const qrX = isWide ? w - pad - qrOuter : w - pad - qrOuter;
  const qrY = isWide ? h - pad - qrOuter + 14 : h - pad - qrOuter;

  if (options.showQr !== false) {
    ctx.save();
    drawRoundedRect(ctx, qrX, qrY, qrOuter, qrOuter, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    drawQrOnCanvas(
      ctx,
      options.qrUrl || 'https://book.loganathanm.in',
      qrX + qrBoxPad,
      qrY + qrBoxPad,
      qrSize
    );
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `700 ${isWide ? 16 : 19}px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.fillText('SCAN TO BOOK', qrX + qrOuter / 2, qrY - 14);
    ctx.restore();
  }

  // Footer CTA Pill on left bottom (when vertical/square)
  if (!isWide) {
    const ctaW = Math.min(w - pad * 2 - (options.showQr !== false ? qrOuter + 28 : 0), 560);
    const ctaH = 92;
    const ctaY = h - pad - ctaH;

    ctx.save();
    drawRoundedRect(ctx, pad, ctaY, ctaW, ctaH, 22);
    const btnGrad = ctx.createLinearGradient(pad, ctaY, pad + ctaW, ctaY + ctaH);
    btnGrad.addColorStop(0, primary);
    btnGrad.addColorStop(1, '#1D4ED8');
    ctx.fillStyle = btnGrad;
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 30px ${fontStack}`;
    ctx.fillText(options.ctaText || 'Book Free Consultation →', pad + ctaW / 2, ctaY + ctaH / 2, ctaW - 36);

    // Website link above CTA
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `700 24px ${fontStack}`;
    ctx.fillText(options.websiteDisplay || 'book.loganathanm.in', pad, ctaY - 38);
    ctx.restore();
  }
}
