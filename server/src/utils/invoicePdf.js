import PDFDocument from 'pdfkit';
import { env } from '../config/env.js';

const SITE_HOST = (env.siteUrl || 'https://book.loganathanm.in').replace(/^https?:\/\//, '');

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 36;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const FOOTER_H = 52;
const FOOTER_Y = PAGE_H - FOOTER_H;

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n) {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${TENS[t]}-${ONES[o]}` : TENS[t];
}

function threeDigitsToWords(n) {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts = [];
  if (h) parts.push(`${ONES[h]} Hundred`);
  if (rem) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

export function amountToWordsInr(paise) {
  let num = Math.max(0, Math.round(Number(paise || 0) / 100));
  if (num === 0) return 'Rupees Zero Only';

  const parts = [];
  const crore = Math.floor(num / 10000000);
  num %= 10000000;
  const lakh = Math.floor(num / 100000);
  num %= 100000;
  const thousand = Math.floor(num / 1000);
  num %= 1000;

  if (crore) parts.push(`${threeDigitsToWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (num) parts.push(threeDigitsToWords(num));

  return `Rupees ${parts.join(' ')} Only`;
}

function sanitizePdfText(value) {
  return String(value || '')
    .replace(/[^\x20-\x7E\xA0-\xFF\u2013\u2014\u2022]/g, '')
    .trim();
}

function formatInrDigits(paise) {
  return Math.round(Number(paise || 0) / 100).toLocaleString('en-IN');
}

function formatIstDateTime(isoOrDate) {
  const d = new Date(isoOrDate || Date.now());
  const datePart = d.toLocaleDateString('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d
    .toLocaleTimeString('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
    .toUpperCase();
  return `${datePart}, ${timePart}`;
}

/**
 * Draws the custom LN </> vector emblem cleanly in PDFKit (no external raster files).
 */
function drawLnLogoMark(doc, x, y, targetWidth, opacity = 1) {
  const scale = targetWidth / 116;
  doc.save();
  doc.translate(x, y);
  doc.scale(scale);
  if (opacity < 1) {
    doc.fillOpacity(opacity);
    doc.strokeOpacity(opacity);
  }

  // Right white vertical fold
  const gradRight = doc.linearGradient(80, 16, 96, 92);
  gradRight.stop(0, '#FFFFFF').stop(1, '#DCE7F7');
  doc
    .moveTo(80, 28)
    .lineTo(96, 15)
    .lineTo(96, 86)
    .bezierCurveTo(96, 90, 91, 93, 87, 90)
    .lineTo(80, 82)
    .closePath()
    .fill(gradRight);

  // Left blue L shape
  const gradL = doc.linearGradient(16, 14, 72, 92);
  gradL.stop(0, '#00C6FF').stop(1, '#0052FF');
  doc
    .moveTo(16, 25)
    .lineTo(31, 14)
    .lineTo(31, 70)
    .bezierCurveTo(31, 74, 34, 76, 38, 76)
    .lineTo(66, 76)
    .lineTo(76, 92)
    .lineTo(28, 92)
    .bezierCurveTo(20, 92, 16, 87, 16, 79)
    .lineTo(16, 25)
    .closePath()
    .fill(gradL);

  // Diagonal blue N ribbon
  const gradDiag = doc.linearGradient(40, 22, 96, 88);
  gradDiag.stop(0, '#00BFFF').stop(1, '#004CE6');
  doc
    .moveTo(42, 23)
    .bezierCurveTo(45, 20, 51, 20, 55, 24)
    .lineTo(94, 64)
    .bezierCurveTo(96, 66, 96, 70, 96, 74)
    .lineTo(96, 86)
    .lineTo(43, 35)
    .bezierCurveTo(39, 31, 39, 26, 42, 23)
    .closePath()
    .fill(gradDiag);

  // Inner </> code brackets
  doc.lineWidth(4).lineCap('round').lineJoin('round').strokeColor('#00B8FF');
  doc.moveTo(42, 46).lineTo(35, 53).lineTo(42, 60).stroke();
  doc.moveTo(51, 44).lineTo(46, 62).stroke();
  doc.moveTo(55, 46).lineTo(62, 53).lineTo(55, 60).stroke();

  doc.restore();
}

/**
 * Draws a crisp vector Indian Rupee glyph (₹) because PDFKit Helvetica lacks U+20B9.
 */
function drawRupeeGlyph(doc, x, topY, fontSize, color) {
  const gx = x;
  const gy = topY + fontSize * 0.2;
  const w = fontSize * 0.5;
  const h = fontSize * 0.69;

  doc.save();
  doc
    .lineWidth(Math.max(0.85, fontSize * 0.088))
    .lineCap('round')
    .lineJoin('round')
    .strokeColor(color);

  // Top bar + second horizontal bar
  doc.moveTo(gx, gy).lineTo(gx + w, gy).stroke();
  doc.moveTo(gx, gy + h * 0.28).lineTo(gx + w * 0.92, gy + h * 0.28).stroke();

  // Curved upper loop & diagonal tail
  doc
    .moveTo(gx + w * 0.16, gy)
    .lineTo(gx + w * 0.36, gy)
    .bezierCurveTo(
      gx + w * 0.78,
      gy,
      gx + w * 0.78,
      gy + h * 0.54,
      gx + w * 0.18,
      gy + h * 0.54
    )
    .lineTo(gx + w * 0.74, gy + h)
    .stroke();

  doc.restore();
  return w;
}

function drawRupeeAmountRight(doc, { rightX, y, paise, fontSize, fontName, color, prefix = '' }) {
  const digits = formatInrDigits(paise);
  doc.font(fontName).fontSize(fontSize).fillColor(color);

  const numW = doc.widthOfString(digits);
  const glyphW = fontSize * 0.5;
  const gap = Math.max(1.5, fontSize * 0.12);
  const glyphX = rightX - numW - gap - glyphW;

  if (prefix) {
    const prefixW = doc.widthOfString(prefix);
    doc.text(prefix, glyphX - prefixW - 1, y, { lineBreak: false });
  }

  drawRupeeGlyph(doc, glyphX, y, fontSize, color);
  doc.text(digits, rightX - numW, y, { lineBreak: false });
}

function drawHeaderBanner(doc, { order, isPaid, isSample }) {
  // Deep navy gradient background
  doc.save();
  doc.rect(0, 0, PAGE_W, 156).clip();

  const headerGrad = doc.linearGradient(0, 0, PAGE_W, 156);
  headerGrad.stop(0, '#040B1A').stop(0.55, '#091A3E').stop(1, '#0B2869');
  doc.rect(0, 0, PAGE_W, 156).fill(headerGrad);

  // Subtle radial ambient highlights
  doc.fillOpacity(0.14).fillColor('#2563EB').circle(540, 20, 175).fill();
  doc.fillOpacity(0.09).fillColor('#00B8FF').circle(95, 70, 120).fill();
  doc.fillOpacity(1);
  doc.restore();

  // Bottom cyan-blue hairline accent bar
  const stripeGrad = doc.linearGradient(0, 156, PAGE_W, 156);
  stripeGrad.stop(0, '#00B8FF').stop(0.6, '#2563EB').stop(1, '#1D4ED8');
  doc.rect(0, 156, PAGE_W, 4).fill(stripeGrad);

  // Left brand lockup: LN </> + Loganathanm.in + WEB DEVELOPER
  const lockupCenterX = 121;
  drawLnLogoMark(doc, lockupCenterX - 42, 16, 86, 1);

  doc.font('Helvetica-Bold').fontSize(17.5);
  const part1 = 'Loganathanm';
  const part2 = '.in';
  const w1 = doc.widthOfString(part1);
  const w2 = doc.widthOfString(part2);
  const wordStartX = lockupCenterX - (w1 + w2) / 2;
  doc.fillColor('#FFFFFF').text(part1, wordStartX, 98, { lineBreak: false });
  doc.fillColor('#00B8FF').text(part2, wordStartX + w1, 98, { lineBreak: false });

  doc.font('Helvetica').fontSize(6.6);
  const subtitleText = 'W E B   D E V E L O P E R';
  const subW = doc.widthOfString(subtitleText);
  const subX = lockupCenterX - subW / 2;
  doc.fillColor('#93C5FD').text(subtitleText, subX, 123, { lineBreak: false });
  doc
    .lineWidth(0.9)
    .strokeColor('#00B8FF')
    .moveTo(subX - 24, 126.2)
    .lineTo(subX - 7, 126.2)
    .stroke()
    .moveTo(subX + subW + 7, 126.2)
    .lineTo(subX + subW + 24, 126.2)
    .stroke();

  // Right invoice title & order meta
  doc
    .font('Helvetica-Bold')
    .fontSize(27)
    .fillColor('#FFFFFF')
    .text('INVOICE', 330, 24, { width: PAGE_W - MARGIN_X - 330, align: 'right' });

  const rightColW = PAGE_W - MARGIN_X - 330;
  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor('#94A3B8')
    .text('Invoice / Order No.', 330, 58, { width: rightColW, align: 'right' });
  doc
    .font('Helvetica-Bold')
    .fontSize(10.5)
    .fillColor('#FFFFFF')
    .text(sanitizePdfText(order.orderCode), 330, 69, { width: rightColW, align: 'right' });

  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor('#94A3B8')
    .text('Issued on (IST)', 330, 88, { width: rightColW, align: 'right' });
  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor('#FFFFFF')
    .text(formatIstDateTime(order.createdAt), 330, 99, { width: rightColW, align: 'right' });

  // Status badge pill
  const pillText = isSample
    ? 'PAID  \u00B7  SAMPLE'
    : isPaid
      ? 'PAID'
      : sanitizePdfText(String(order.status || 'PENDING').replace(/_/g, ' ').toUpperCase());
  doc.font('Helvetica-Bold').fontSize(7.8);
  const pillTextW = doc.widthOfString(pillText);
  const pillW = pillTextW + 28;
  const pillX = PAGE_W - MARGIN_X - pillW;
  const pillY = 121;

  doc
    .roundedRect(pillX, pillY, pillW, 19, 9.5)
    .fillColor(isPaid ? '#064E3B' : '#1E3A8A')
    .fill();
  doc
    .roundedRect(pillX, pillY, pillW, 19, 9.5)
    .lineWidth(0.8)
    .strokeColor(isPaid ? '#10B981' : '#60A5FA')
    .stroke();
  doc.fillColor(isPaid ? '#34D399' : '#93C5FD').circle(pillX + 10.5, pillY + 9.5, 2.5).fill();
  doc
    .fillColor(isPaid ? '#6EE7B7' : '#DBEAFE')
    .text(pillText, pillX + 17, pillY + 5.6, { lineBreak: false });
}

function drawCardTitle(doc, x, y, title) {
  doc.roundedRect(x + 12, y + 13, 2.5, 9, 1.2).fill('#2563EB');
  doc
    .font('Helvetica-Bold')
    .fontSize(8)
    .fillColor('#2563EB')
    .text(title, x + 20, y + 13.5, { lineBreak: false });
}

function drawThreeCardsRow(doc, { order, payment, isPaid, isSample, siteSettings }) {
  const y = 178;
  const gap = 12;
  const cardW = (CONTENT_W - gap * 2) / 3;
  const cardH = 108;

  for (let i = 0; i < 3; i += 1) {
    const cx = MARGIN_X + i * (cardW + gap);
    doc.roundedRect(cx, y, cardW, cardH, 10).fill('#F8FAFF');
    doc.roundedRect(cx, y, cardW, cardH, 10).lineWidth(0.75).strokeColor('#E2E8F0').stroke();
  }

  const brandName = sanitizePdfText(siteSettings?.brand || 'Loga ML');
  const ownerName = sanitizePdfText(siteSettings?.owner || 'Loganathan M');
  const brandAddress = sanitizePdfText(siteSettings?.contact?.address || 'Bengaluru, Karnataka, India');
  const brandEmail = sanitizePdfText(siteSettings?.contact?.email || 'support@loganathanm.in');

  // Card 1: FROM
  const c1x = MARGIN_X;
  drawCardTitle(doc, c1x, y, 'FROM');
  doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#0F172A').text(brandName, c1x + 12, y + 31);
  doc
    .font('Helvetica')
    .fontSize(8.2)
    .fillColor('#475569')
    .text(`by ${ownerName}`, c1x + 12, y + 46)
    .text(brandAddress, c1x + 12, y + 59, { width: cardW - 24, ellipsis: true })
    .text(brandEmail, c1x + 12, y + 72, { width: cardW - 24, ellipsis: true })
    .text(SITE_HOST, c1x + 12, y + 85, { width: cardW - 24, ellipsis: true });

  // Card 2: BILLED TO
  const c2x = MARGIN_X + cardW + gap;
  drawCardTitle(doc, c2x, y, 'BILLED TO');
  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor('#0F172A')
    .text(sanitizePdfText(order.customerName || 'Client'), c2x + 12, y + 31, {
      width: cardW - 24,
      ellipsis: true,
    });
  const orgLine =
    order.customerCompany ||
    order.requirements?.businessName ||
    (order.customerAddress ? '' : 'Client Website Project');
  const contactLine = order.customerEmail || order.customerPhone || '';
  const secondaryLine = order.customerEmail ? order.customerPhone || '' : '';

  doc
    .font('Helvetica')
    .fontSize(8.2)
    .fillColor('#475569')
    .text(sanitizePdfText(orgLine || order.customerAddress || 'Client Project'), c2x + 12, y + 46, {
      width: cardW - 24,
      ellipsis: true,
    })
    .text(sanitizePdfText(contactLine), c2x + 12, y + 59, {
      width: cardW - 24,
      ellipsis: true,
    })
    .fillColor('#64748B')
    .text(
      isSample ? '(Demo Client)' : sanitizePdfText(secondaryLine),
      c2x + 12,
      y + 72,
      { width: cardW - 24, ellipsis: true }
    );
  if (order.customerAddress && orgLine) {
    doc
      .font('Helvetica')
      .fontSize(7.6)
      .fillColor('#64748B')
      .text(sanitizePdfText(order.customerAddress), c2x + 12, y + 85, {
        width: cardW - 24,
        ellipsis: true,
      });
  }

  // Card 3: PAYMENT
  const c3x = MARGIN_X + (cardW + gap) * 2;
  drawCardTitle(doc, c3x, y, 'PAYMENT');
  const paymentRows = [
    {
      label: 'Status',
      value: isPaid ? 'Paid' : sanitizePdfText(String(order.status || 'Pending').replace(/_/g, ' ')),
      valueColor: isPaid ? '#059669' : '#D97706',
      small: false,
    },
    {
      label: 'Method',
      value: sanitizePdfText(order.paymentMethod || 'Razorpay'),
      valueColor: '#0F172A',
      small: false,
    },
    {
      label: 'Txn ID',
      value: sanitizePdfText(
        payment?.razorpayPaymentId || order.transactionId || (isPaid ? 'Settled' : 'Pending')
      ),
      valueColor: '#334155',
      small: true,
    },
    { label: 'Currency', value: 'INR', valueColor: '#0F172A', small: false },
  ];

  paymentRows.forEach((row, idx) => {
    const ry = y + 32 + idx * 17;
    doc.font('Helvetica').fontSize(8.2).fillColor('#64748B').text(row.label, c3x + 12, ry);
    doc
      .font(row.small ? 'Helvetica' : 'Helvetica-Bold')
      .fontSize(row.small ? 7.4 : 8.3)
      .fillColor(row.valueColor)
      .text(row.value, c3x + 54, ry + (row.small ? 0.5 : 0), {
        width: cardW - 66,
        align: 'right',
        ellipsis: true,
        lineBreak: false,
      });
  });

  return y + cardH;
}

function drawFooterStrip(doc, isSample) {
  doc.rect(0, FOOTER_Y - 2, PAGE_W, 2).fill('#2563EB');
  doc.rect(0, FOOTER_Y, PAGE_W, FOOTER_H).fill('#071022');

  doc
    .font('Helvetica')
    .fontSize(7.8)
    .fillColor('#CBD5E1')
    .text(
      `${SITE_HOST}  \u00B7  support@loganathanm.in  \u00B7  Bengaluru, India`,
      MARGIN_X,
      FOOTER_Y + 12,
      { lineBreak: false }
    )
    .text(
      'Computer-generated invoice \u00B7 No signature required',
      310,
      FOOTER_Y + 12,
      { width: PAGE_W - MARGIN_X - 310, align: 'right', lineBreak: false }
    );

  doc
    .font('Helvetica')
    .fontSize(7.3)
    .fillColor('#64748B')
    .text(
      isSample
        ? 'Sample invoice (PDF preview). Real invoices are generated automatically after Razorpay payment.'
        : 'Verified Razorpay tax/payment receipt generated by Loga ML.',
      MARGIN_X,
      FOOTER_Y + 29,
      { width: CONTENT_W, align: 'center', lineBreak: false }
    );
}

export function renderInvoicePdfBuffer({ order, payment, isSample = false, siteSettings = null }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 0, size: 'A4' });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const statusStr = String(order.status || '').toLowerCase();
    const isPaid = statusStr.startsWith('paid');

    drawHeaderBanner(doc, { order, isPaid, isSample });
    const cardsBottom = drawThreeCardsRow(doc, { order, payment, isPaid, isSample, siteSettings });

    // Build table rows (supports custom Admin invoice line items OR package order snapshot)
    let lineItems;
    if (Array.isArray(order.items) && order.items.length > 0) {
      lineItems = order.items.map((item) => {
        const qty = Math.max(1, Number(item.qty || 1));
        const unitPaise = Math.round(Number(item.unitPricePaise ?? item.pricePaise ?? 0));
        const lineTotalPaise = Math.round(Number(item.pricePaise ?? unitPaise * qty));
        const descBase = item.description || item.desc || '';
        const qtyText = qty > 1 ? `${qty} × Rs.${formatInrDigits(unitPaise)}` : '';
        return {
          title: sanitizePdfText(item.title || 'Service Item'),
          desc: sanitizePdfText([descBase, qtyText].filter(Boolean).join(' • ') || 'Custom website service'),
          badge: sanitizePdfText(item.badge || (qty > 1 ? `Qty ${qty}` : 'Service')),
          pricePaise: lineTotalPaise,
        };
      });
    } else {
      const pkgSub = order.packageSnapshot?.subtitle
        ? ` \u2013 ${order.packageSnapshot.subtitle}`
        : '';
      lineItems = [
        {
          title: `${sanitizePdfText(order.packageSnapshot?.name || order.packageSlug)}${pkgSub} Package`,
          desc: sanitizePdfText(
            order.packageSnapshot?.invoiceDesc ||
              'Custom responsive website, consultation support & live milestone tracking'
          ),
          badge: `${order.packageSnapshot?.deliveryDays || '-'} days`,
          pricePaise: order.packageSnapshot?.pricePaise ?? order.subtotalPaise,
        },
        ...(order.addons || []).map((addon) => ({
          title: `Add-on: ${sanitizePdfText(addon.name)}`,
          desc: sanitizePdfText(
            addon.invoiceDesc ||
              (addon.billing === 'monthly'
                ? 'Monthly updates, monitoring & backups'
                : 'Configured alongside your website package')
          ),
          badge: addon.billing === 'monthly' ? 'Monthly' : 'One-time',
          pricePaise: addon.pricePaise,
        })),
      ];
    }

    // Navy Table Header
    let cursorY = cardsBottom + 20;
    doc.roundedRect(MARGIN_X, cursorY, CONTENT_W, 30, 6).fill('#071022');
    doc.font('Helvetica-Bold').fontSize(8).fillColor('#E2E8F0');
    doc.text('#', MARGIN_X + 14, cursorY + 11, { lineBreak: false });
    doc.text('DESCRIPTION', MARGIN_X + 44, cursorY + 11, { lineBreak: false });
    doc.text('DELIVERY', MARGIN_X + 312, cursorY + 11, { width: 82, align: 'center', lineBreak: false });
    doc.text('AMOUNT', PAGE_W - MARGIN_X - 104, cursorY + 11, {
      width: 90,
      align: 'right',
      lineBreak: false,
    });
    cursorY += 30;

    // Subtle LN watermark behind line items
    const rowH = lineItems.length > 4 ? 42 : 48;
    const estTableH = lineItems.length * rowH;
    drawLnLogoMark(doc, (PAGE_W - 115) / 2, cursorY + Math.max(8, (estTableH - 105) / 2), 115, 0.045);

    lineItems.forEach((item, idx) => {
      if (cursorY + rowH > PAGE_H - 250) {
        drawFooterStrip(doc, isSample);
        doc.addPage();
        cursorY = 36;
      }

      if (idx % 2 === 1) {
        doc.save().fillOpacity(0.65).rect(MARGIN_X, cursorY, CONTENT_W, rowH).fill('#F8FAFC').restore();
      }

      // Row index
      doc
        .font('Helvetica-Bold')
        .fontSize(8.8)
        .fillColor('#94A3B8')
        .text(String(idx + 1).padStart(2, '0'), MARGIN_X + 14, cursorY + 13, { lineBreak: false });

      // Title + Description
      doc
        .font('Helvetica-Bold')
        .fontSize(9.8)
        .fillColor('#0F172A')
        .text(item.title, MARGIN_X + 44, cursorY + 10, {
          width: 262,
          ellipsis: true,
          lineBreak: false,
        });
      doc
        .font('Helvetica')
        .fontSize(8.1)
        .fillColor('#64748B')
        .text(item.desc, MARGIN_X + 44, cursorY + 25, {
          width: 262,
          ellipsis: true,
          lineBreak: false,
        });

      // Delivery pill
      const badgeW = 58;
      const badgeX = MARGIN_X + 312 + (82 - badgeW) / 2;
      const badgeY = cursorY + (rowH - 18) / 2;
      doc.roundedRect(badgeX, badgeY, badgeW, 18, 9).fill('#EFF6FF');
      doc
        .font('Helvetica-Bold')
        .fontSize(7.8)
        .fillColor('#2563EB')
        .text(item.badge, badgeX, badgeY + 5.2, {
          width: badgeW,
          align: 'center',
          lineBreak: false,
        });

      // Right-aligned amount with vector ₹
      drawRupeeAmountRight(doc, {
        rightX: PAGE_W - MARGIN_X - 14,
        y: cursorY + (rowH - 11) / 2,
        paise: item.pricePaise,
        fontSize: 10,
        fontName: 'Helvetica-Bold',
        color: '#0F172A',
      });

      doc
        .moveTo(MARGIN_X, cursorY + rowH)
        .lineTo(PAGE_W - MARGIN_X, cursorY + rowH)
        .lineWidth(0.7)
        .strokeColor('#E2E8F0')
        .stroke();

      cursorY += rowH;
    });

    // Guard space for Summary + Thank You block + Footer
    if (cursorY > PAGE_H - 315) {
      drawFooterStrip(doc, isSample);
      doc.addPage();
      cursorY = 36;
    }

    // Two-column Summary & Notes
    const summaryY = cursorY + 20;
    const leftX = MARGIN_X;
    const leftW = 265;

    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor('#2563EB')
      .text('AMOUNT IN WORDS', leftX, summaryY);
    doc
      .font('Helvetica-Bold')
      .fontSize(9.2)
      .fillColor('#0F172A')
      .text(amountToWordsInr(order.totalPaise), leftX, summaryY + 14, { width: leftW });

    const wordsHeight = doc.heightOfString(amountToWordsInr(order.totalPaise), { width: leftW });
    const notesY = summaryY + 24 + wordsHeight;
    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor('#2563EB')
      .text('NOTES', leftX, notesY);

    const defaultNotes = [
      'Project starts once requirements are approved.',
      'Includes 7 days of free post-delivery support.',
      'Track progress anytime from your dashboard.',
    ];
    const rawNotes =
      Array.isArray(order.notes) && order.notes.length > 0 ? order.notes : defaultNotes;
    const notes = rawNotes.slice(0, 4).map((n) => `\u2022 ${sanitizePdfText(n)}`);
    doc.font('Helvetica').fontSize(8.2).fillColor('#475569');
    notes.forEach((line, i) => {
      doc.text(line, leftX, notesY + 14 + i * 13.5, { width: leftW + 15 });
    });

    // Right Column Totals & TOTAL PAID pill
    const rightColX = 338;
    const rightEdgeX = PAGE_W - MARGIN_X;
    let totalRowY = summaryY;

    doc.font('Helvetica').fontSize(9.2).fillColor('#64748B').text('Subtotal', rightColX, totalRowY);
    drawRupeeAmountRight(doc, {
      rightX: rightEdgeX,
      y: totalRowY,
      paise: order.subtotalPaise,
      fontSize: 9.5,
      fontName: 'Helvetica-Bold',
      color: '#0F172A',
    });
    totalRowY += 20;

    if (Number(order.discountPaise || 0) > 0) {
      const couponTag = order.couponCode
        ? `Discount (${sanitizePdfText(order.couponCode)})`
        : 'Discount';
      const label =
        order.discountLabel ||
        (order.couponCode === 'FLAT500'
          ? 'Discount  (FLAT500)'
          : order.couponCode === 'WELCOME10'
            ? 'Discount  (WELCOME10 \u00B7 10%)'
            : couponTag);
      doc.font('Helvetica').fontSize(9).fillColor('#64748B').text(sanitizePdfText(label), rightColX, totalRowY);
      drawRupeeAmountRight(doc, {
        rightX: rightEdgeX,
        y: totalRowY,
        paise: order.discountPaise,
        fontSize: 9.5,
        fontName: 'Helvetica-Bold',
        color: '#059669',
        prefix: '\u2013 ',
      });
      totalRowY += 20;
    }

    const taxPaise = Math.round(Number(order.taxPaise || 0));
    const taxLabel =
      order.taxLabel ||
      (Number(order.taxPercent || 0) > 0 ? `Tax / GST (${order.taxPercent}%)` : 'Tax / GST');
    doc.font('Helvetica').fontSize(9.2).fillColor('#64748B').text(sanitizePdfText(taxLabel), rightColX, totalRowY);
    if (taxPaise > 0) {
      drawRupeeAmountRight(doc, {
        rightX: rightEdgeX,
        y: totalRowY,
        paise: taxPaise,
        fontSize: 9.5,
        fontName: 'Helvetica-Bold',
        color: '#0F172A',
      });
    } else {
      doc
        .font('Helvetica-Bold')
        .fontSize(9.2)
        .fillColor('#0F172A')
        .text('Not applicable', rightColX + 80, totalRowY, {
          width: rightEdgeX - (rightColX + 80),
          align: 'right',
          lineBreak: false,
        });
    }
    totalRowY += 24;

    // Gradient TOTAL PAID pill
    const totalBoxW = rightEdgeX - rightColX;
    const totalBoxH = 42;
    const boxGrad = doc.linearGradient(rightColX, totalRowY, rightEdgeX, totalRowY + totalBoxH);
    boxGrad.stop(0, '#2563EB').stop(1, '#1D9BF0');
    doc.roundedRect(rightColX, totalRowY, totalBoxW, totalBoxH, 10).fill(boxGrad);

    doc
      .font('Helvetica-Bold')
      .fontSize(8.8)
      .fillColor('#FFFFFF')
      .text(isPaid ? 'TOTAL PAID' : 'TOTAL DUE', rightColX + 16, totalRowY + 16, {
        lineBreak: false,
      });

    drawRupeeAmountRight(doc, {
      rightX: rightEdgeX - 16,
      y: totalRowY + 12.5,
      paise: order.totalPaise,
      fontSize: 16.5,
      fontName: 'Helvetica-Bold',
      color: '#FFFFFF',
    });

    // Thank you + Founder Signoff Block above bottom bar
    const signY = Math.max(Math.max(notesY + 62, totalRowY + totalBoxH + 34), FOOTER_Y - 88);
    doc
      .moveTo(MARGIN_X, signY)
      .lineTo(PAGE_W - MARGIN_X, signY)
      .lineWidth(0.75)
      .strokeColor('#E2E8F0')
      .stroke();

    doc
      .font('Helvetica-Bold')
      .fontSize(14.5)
      .fillColor('#0F172A')
      .text('Thank you for choosing Loga ML!', MARGIN_X, signY + 18, { lineBreak: false });
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#64748B')
      .text('Questions about this invoice? Reach us at support@loganathanm.in', MARGIN_X, signY + 38, {
        lineBreak: false,
      });

    // Right Founder Badge
    const fBadgeX = 398;
    const fBadgeY = signY + 18;
    doc.roundedRect(fBadgeX, fBadgeY, 34, 34, 8).fill('#EFF6FF');
    doc.roundedRect(fBadgeX, fBadgeY, 34, 34, 8).lineWidth(0.8).strokeColor('#BFDBFE').stroke();
    drawLnLogoMark(doc, fBadgeX + 4, fBadgeY + 4, 26, 1);

    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#0F172A')
      .text('Loganathan M', fBadgeX + 42, fBadgeY + 5, { lineBreak: false });
    doc
      .font('Helvetica')
      .fontSize(8.2)
      .fillColor('#64748B')
      .text('Founder, Loga ML', fBadgeX + 42, fBadgeY + 19, { lineBreak: false });

    drawFooterStrip(doc, isSample);
    doc.end();
  });
}
