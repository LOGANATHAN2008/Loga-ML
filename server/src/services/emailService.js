import { env } from '../config/env.js';

const EMAILJS_REST_URL = 'https://api.emailjs.com/api/v1.0/email/send';
const RESEND_REST_URL = 'https://api.resend.com/emails';

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildBrandEmailHtml({ eyebrow, title, subtitle, rows = [], ctaLabel = '', ctaUrl = '', footerNote = '' }) {
  const rowsHtml = rows
    .filter((r) => r.value)
    .map(
      (r) => `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;color:#475569;font-size:13px;width:38%;vertical-align:top;">
          ${escapeHtml(r.label)}
        </td>
        <td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;color:#0F172A;font-size:13px;font-weight:600;vertical-align:top;">
          ${r.href ? `<a href="${escapeHtml(r.href)}" style="color:#2563EB;text-decoration:underline;">${escapeHtml(r.value)}</a>` : escapeHtml(r.value)}
        </td>
      </tr>`
    )
    .join('');

  return `
  <div style="margin:0;padding:24px;background:#F1F5F9;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" style="max-width:600px;width:100%;margin:0 auto;background:#FFFFFF;border:1px solid #BFDBFE;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="background:#0B2869;padding:24px 28px;color:#FFFFFF;">
          <div style="font-size:11px;letter-spacing:1.6px;text-transform:uppercase;color:#93C5FD;font-weight:700;">
            ${escapeHtml(eyebrow || 'LOGA ML')}
          </div>
          <h1 style="margin:8px 0 4px;font-size:22px;line-height:1.3;color:#FFFFFF;">
            ${escapeHtml(title)}
          </h1>
          <p style="margin:0;font-size:13px;color:#DBEAFE;">
            ${escapeHtml(subtitle)}
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 28px;">
          <table role="presentation" style="width:100%;border-collapse:collapse;border:1px solid #E2E8F0;border-radius:10px;overflow:hidden;">
            ${rowsHtml}
          </table>
          ${
            ctaLabel && ctaUrl
              ? `<div style="margin-top:22px;text-align:center;">
                  <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#2563EB;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:700;padding:12px 24px;border-radius:10px;">
                    ${escapeHtml(ctaLabel)}
                  </a>
                </div>`
              : ''
          }
          ${
            footerNote
              ? `<p style="margin:20px 0 0;font-size:12px;line-height:1.6;color:#64748B;">${escapeHtml(footerNote)}</p>`
              : ''
          }
        </td>
      </tr>
      <tr>
        <td style="background:#F8FAFC;padding:16px 28px;border-top:1px solid #E2E8F0;font-size:11px;color:#64748B;text-align:center;">
          Loga ML by Loganathan M &bull; <a href="${escapeHtml(env.siteUrl)}" style="color:#2563EB;text-decoration:none;">${escapeHtml(env.siteUrl.replace(/^https?:\/\//, ''))}</a> &bull; ${escapeHtml(env.admin.email)}
        </td>
      </tr>
    </table>
  </div>`.trim();
}

async function sendViaSmtp({ toEmail, subject, html, text, attachments = [] }) {
  if (!env.mail.smtpUser || !env.mail.smtpPass || !env.mail.smtpHost) {
    return null;
  }

  let nodemailerMod;
  try {
    nodemailerMod = await import('nodemailer');
  } catch {
    console.warn(
      '[email] SMTP credentials are set, but "nodemailer" is not installed. Run "npm --prefix server install nodemailer".'
    );
    return { sent: false, provider: 'smtp', error: 'nodemailer package not installed' };
  }

  try {
    const transporter = nodemailerMod.default.createTransport({
      host: env.mail.smtpHost,
      port: env.mail.smtpPort,
      secure: env.mail.smtpSecure,
      auth: {
        user: env.mail.smtpUser,
        pass: env.mail.smtpPass,
      },
    });

    await transporter.sendMail({
      from: env.mail.from,
      to: toEmail,
      subject,
      text,
      html,
      attachments: attachments.map((att) => ({
        filename: att.filename,
        content: att.content,
        contentType: att.contentType || 'text/calendar; charset=utf-8',
      })),
    });

    return { sent: true, provider: 'smtp' };
  } catch (err) {
    console.warn('[email] SMTP delivery failed:', err.message);
    return { sent: false, provider: 'smtp', error: err.message };
  }
}

async function sendViaResend({ toEmail, subject, html, text, attachments = [] }) {
  if (!env.mail.resendApiKey) return null;

  try {
    const payload = {
      from: env.mail.from,
      to: [toEmail],
      subject,
      html,
      text,
      ...(attachments.length > 0
        ? {
            attachments: attachments.map((att) => ({
              filename: att.filename,
              content: Buffer.from(att.content, 'utf8').toString('base64'),
            })),
          }
        : {}),
    };

    const response = await fetch(RESEND_REST_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.mail.resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn('[email] Resend API returned non-200:', response.status, errText);
      return { sent: false, provider: 'resend', error: errText };
    }

    return { sent: true, provider: 'resend' };
  } catch (err) {
    console.warn('[email] Resend API request failed:', err.message);
    return { sent: false, provider: 'resend', error: err.message };
  }
}

async function sendViaEmailJsRest(templateId, templateParams) {
  if (
    !env.emailjs.serviceId ||
    !env.emailjs.publicKey ||
    !env.emailjs.privateKey ||
    !templateId
  ) {
    return null;
  }

  try {
    const response = await fetch(EMAILJS_REST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: env.emailjs.serviceId,
        template_id: templateId,
        user_id: env.emailjs.publicKey,
        accessToken: env.emailjs.privateKey,
        template_params: templateParams,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.warn('[email] EmailJS API returned non-200:', response.status, text);
      return { sent: false, provider: 'emailjs', error: text };
    }
    return { sent: true, provider: 'emailjs' };
  } catch (err) {
    console.warn('[email] Failed to send EmailJS message:', err.message);
    return { sent: false, provider: 'emailjs', error: err.message };
  }
}

async function deliverEmail({
  toEmail,
  subject,
  html,
  text,
  attachments = [],
  emailJsTemplateId = '',
  emailJsParams = {},
}) {
  if (!toEmail) {
    return { sent: false, skipped: true, reason: 'missing_recipient' };
  }

  const smtpRes = await sendViaSmtp({ toEmail, subject, html, text, attachments });
  if (smtpRes?.sent) return smtpRes;

  const resendRes = await sendViaResend({ toEmail, subject, html, text, attachments });
  if (resendRes?.sent) return resendRes;

  const ejsRes = await sendViaEmailJsRest(emailJsTemplateId, emailJsParams);
  if (ejsRes?.sent) return ejsRes;

  const failedError = smtpRes?.error || resendRes?.error || ejsRes?.error || null;
  if (!failedError) {
    console.info('[email] No email provider configured in server/.env; skipping dispatch:', {
      subject,
      to: toEmail,
    });
    return { sent: false, skipped: true, reason: 'not_configured' };
  }

  return { sent: false, skipped: false, reason: failedError };
}

export function buildBookingIcs({ bookingId, name, slotStartIso, slotEndIso, meetLink }) {
  const formatIcsDate = (iso) =>
    new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Loga ML//Consultation Booking//EN',
    'BEGIN:VEVENT',
    `UID:${bookingId}@loganathanm.in`,
    `DTSTAMP:${formatIcsDate(new Date().toISOString())}`,
    `DTSTART:${formatIcsDate(slotStartIso)}`,
    `DTEND:${formatIcsDate(slotEndIso)}`,
    `SUMMARY:Loga ML Consultation - ${name}`,
    `DESCRIPTION:Booking ID: ${bookingId}${meetLink ? `\\nGoogle Meet: ${meetLink}` : ''}`,
    meetLink ? `LOCATION:${meetLink}` : 'LOCATION:Online Consultation',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export async function sendBookingEmails({ booking, slotStartIstLabel }) {
  const icsContent = buildBookingIcs({
    bookingId: booking.bookingId,
    name: booking.name,
    slotStartIso: booking.slotStartIso,
    slotEndIso: booking.slotEndIso,
    meetLink: booking.meetLink,
  });

  const dashboardUrl = `${env.siteUrl}/dashboard/bookings`;
  const meetLabel = booking.meetLink || 'Will be shared shortly by Loganathan M';

  const customerText = [
    `Welcome to Loga ML`,
    `Hi ${booking.name}, your consultation is confirmed!`,
    '',
    `Booking ID: ${booking.bookingId}`,
    `Date & Time (IST): ${slotStartIstLabel}`,
    `Project Type: ${booking.websiteType}`,
    '',
    `Thank you for choosing Loga ML!`,
    `${env.siteUrl} | ${env.admin.email}`,
  ].join('\n');

  const customerHtml = buildBrandEmailHtml({
    eyebrow: 'Welcome to Loga ML',
    title: 'Your Consultation Is Confirmed!',
    subtitle: `Hi ${booking.name}, your booking has been saved to your client account.`,
    rows: [
      { label: 'Booking ID', value: booking.bookingId },
      { label: 'Date & Time (IST)', value: slotStartIstLabel },
      { label: 'Project Type', value: booking.websiteType },
      {
        label: 'Google Meet Link',
        value: booking.meetLink ? 'Join Google Meet' : meetLabel,
        href: booking.meetLink || '',
      },
    ],
    ctaLabel: 'View My Consultations',
    ctaUrl: dashboardUrl,
    footerNote:
      'Thank you for choosing Loga ML! A calendar (.ics) invite is attached — you can reschedule or cancel up to 2 hours before your call.',
  });

  const customerResult = await deliverEmail({
    toEmail: booking.email,
    subject: `Booking Confirmed (${booking.bookingId}) — Loga ML`,
    html: customerHtml,
    text: customerText,
    attachments: [{ filename: `LogaML-Booking-${booking.bookingId}.ics`, content: icsContent }],
    emailJsTemplateId: env.emailjs.templateBooking,
    emailJsParams: {
      to_email: booking.email,
      email: booking.email,
      to_name: booking.name,
      name: booking.name,
      from_name: 'Loga ML',
      reply_to: env.admin.email,
      subject: `Booking Confirmed (${booking.bookingId}) — Loga ML`,
      message: customerText,
      booking_id: booking.bookingId,
      slot_ist: slotStartIstLabel,
      meet_link: meetLabel,
      website_type: booking.websiteType,
      budget_range: booking.budgetRange || '',
      ics_content: icsContent,
    },
  });

  const adminText = [
    `New consultation booking received on Loga ML:`,
    `Booking ID: ${booking.bookingId}`,
    `Client: ${booking.name} (${booking.email} | ${booking.phone})`,
    booking.company ? `Company: ${booking.company}` : '',
    `Date & Time (IST): ${slotStartIstLabel}`,
    `Website Type: ${booking.websiteType}`,
    booking.budgetRange ? `Budget: ${booking.budgetRange}` : '',
    `Google Meet: ${booking.meetLink || 'Calendar Meet unavailable — check credentials'}`,
  ]
    .filter(Boolean)
    .join('\n');

  const adminHtml = buildBrandEmailHtml({
    eyebrow: 'Admin Alert • New Booking',
    title: `New Booking: ${booking.name}`,
    subtitle: `Booking ID ${booking.bookingId} • ${slotStartIstLabel}`,
    rows: [
      { label: 'Client Name', value: booking.name },
      { label: 'Client Email', value: booking.email },
      { label: 'Phone / WhatsApp', value: booking.phone },
      { label: 'Company', value: booking.company || '-' },
      { label: 'Project Type', value: booking.websiteType },
      { label: 'Budget Range', value: booking.budgetRange || '-' },
      { label: 'Slot (IST)', value: slotStartIstLabel },
      {
        label: 'Google Meet',
        value: booking.meetLink ? 'Open Meet Link' : 'Manual link required',
        href: booking.meetLink || '',
      },
    ],
    ctaLabel: 'Open Admin Console',
    ctaUrl: `${env.siteUrl}/admin?tab=bookings`,
  });

  const adminResult = await deliverEmail({
    toEmail: env.admin.email,
    subject: `New Consultation Booking (${booking.bookingId}) — ${booking.name}`,
    html: adminHtml,
    text: adminText,
    attachments: [{ filename: `LogaML-Booking-${booking.bookingId}.ics`, content: icsContent }],
    emailJsTemplateId: env.emailjs.templateBooking,
    emailJsParams: {
      to_email: env.admin.email,
      email: env.admin.email,
      to_name: env.admin.name,
      name: booking.name,
      from_name: booking.name,
      reply_to: booking.email,
      subject: `New Consultation Booking (${booking.bookingId}) — ${booking.name}`,
      message: adminText,
      booking_id: booking.bookingId,
      slot_ist: slotStartIstLabel,
      meet_link: booking.meetLink || 'Calendar Meet unavailable — check credentials',
      website_type: booking.websiteType,
      customer_email: booking.email,
      customer_phone: booking.phone,
    },
  });

  return {
    sent: Boolean(customerResult.sent),
    provider: customerResult.provider || null,
    reason: customerResult.reason || null,
    adminSent: Boolean(adminResult.sent),
  };
}

export async function sendBookingCancellationEmails({ booking, slotStartIstLabel, reason }) {
  const cancelReason = reason || 'Cancelled by request';
  const customerText = `Hi ${booking.name},\n\nYour consultation booking (${booking.bookingId}) for ${slotStartIstLabel} has been cancelled.\nReason: ${cancelReason}\n\nYou can book a new time slot anytime at ${env.siteUrl}/book.`;
  const customerHtml = buildBrandEmailHtml({
    eyebrow: 'Loga ML • Booking Update',
    title: 'Consultation Cancelled',
    subtitle: `Booking ID ${booking.bookingId} (${slotStartIstLabel}) has been cancelled.`,
    rows: [
      { label: 'Booking ID', value: booking.bookingId },
      { label: 'Original Slot (IST)', value: slotStartIstLabel },
      { label: 'Reason', value: cancelReason },
    ],
    ctaLabel: 'Book New Time Slot',
    ctaUrl: `${env.siteUrl}/book`,
  });

  await deliverEmail({
    toEmail: booking.email,
    subject: `Booking Cancelled (${booking.bookingId}) — Loga ML`,
    html: customerHtml,
    text: customerText,
    emailJsTemplateId: env.emailjs.templateBooking,
    emailJsParams: {
      to_email: booking.email,
      to_name: booking.name,
      subject: `Booking Cancelled (${booking.bookingId}) — Loga ML`,
      message: customerText,
      booking_id: booking.bookingId,
      slot_ist: slotStartIstLabel,
      reason: cancelReason,
    },
  });

  await deliverEmail({
    toEmail: env.admin.email,
    subject: `Booking Cancelled (${booking.bookingId}) — ${booking.name}`,
    html: customerHtml,
    text: customerText,
    emailJsTemplateId: env.emailjs.templateBooking,
    emailJsParams: {
      to_email: env.admin.email,
      to_name: env.admin.name,
      subject: `Booking Cancelled (${booking.bookingId}) — ${booking.name}`,
      message: customerText,
      booking_id: booking.bookingId,
      slot_ist: slotStartIstLabel,
      reason: cancelReason,
    },
  });
}

export async function sendOrderPaidEmails({ order, paymentId, customerEmail, customerName }) {
  const amountInr = `₹${Math.round(order.totalPaise / 100).toLocaleString('en-IN')}`;
  const packageName = order.packageSnapshot?.name || order.packageSlug;
  const customerText = `Hi ${customerName},\n\nPayment confirmed for ${order.orderCode} (${packageName} — ${amountInr}). Razorpay Payment ID: ${paymentId}.\nTrack progress & download your PDF invoice at ${env.siteUrl}/dashboard/orders.`;

  const customerHtml = buildBrandEmailHtml({
    eyebrow: 'Loga ML • Payment Confirmed',
    title: `Order Confirmed (${order.orderCode})`,
    subtitle: `Thank you ${customerName}! Your website project workspace is now active.`,
    rows: [
      { label: 'Order Code', value: order.orderCode },
      { label: 'Package', value: packageName },
      { label: 'Amount Paid', value: amountInr },
      { label: 'Razorpay Payment ID', value: paymentId || '-' },
    ],
    ctaLabel: 'Open Client Dashboard',
    ctaUrl: `${env.siteUrl}/dashboard/orders`,
  });

  await deliverEmail({
    toEmail: customerEmail,
    subject: `Order & Payment Confirmed (${order.orderCode}) — Loga ML`,
    html: customerHtml,
    text: customerText,
    emailJsTemplateId: env.emailjs.templateOrder,
    emailJsParams: {
      to_email: customerEmail,
      to_name: customerName,
      subject: `Order & Payment Confirmed (${order.orderCode}) — Loga ML`,
      message: customerText,
      order_code: order.orderCode,
      package_name: packageName,
      amount_inr: amountInr,
      payment_id: paymentId,
    },
  });

  await deliverEmail({
    toEmail: env.admin.email,
    subject: `New Paid Order (${order.orderCode}) — ${amountInr}`,
    html: customerHtml,
    text: customerText,
    emailJsTemplateId: env.emailjs.templateOrder,
    emailJsParams: {
      to_email: env.admin.email,
      to_name: env.admin.name,
      subject: `New Paid Order (${order.orderCode}) — ${amountInr}`,
      message: customerText,
      order_code: order.orderCode,
      package_name: packageName,
      amount_inr: amountInr,
      customer_email: customerEmail,
    },
  });
}

export async function sendProjectCompletedEmail({ project, customerEmail, customerName }) {
  const liveUrlLabel = project.liveUrl || 'Available in your dashboard deliverables';
  const text = `Hi ${customerName},\n\nYour project "${project.title}" has reached the Completed stage! Deliverables & links: ${liveUrlLabel}\nVisit ${env.siteUrl}/dashboard to inspect files and submit your review.`;
  const html = buildBrandEmailHtml({
    eyebrow: 'Loga ML • Project Completed',
    title: `${project.title} Is Ready!`,
    subtitle: `Hi ${customerName}, all milestones are complete.`,
    rows: [
      { label: 'Project', value: project.title },
      { label: 'Live URL', value: liveUrlLabel, href: project.liveUrl || '' },
    ],
    ctaLabel: 'Open Deliverables',
    ctaUrl: `${env.siteUrl}/dashboard`,
  });

  await deliverEmail({
    toEmail: customerEmail,
    subject: `Project Completed: ${project.title} — Loga ML`,
    html,
    text,
    emailJsTemplateId: env.emailjs.templateStatus,
    emailJsParams: {
      to_email: customerEmail,
      to_name: customerName,
      subject: `Project Completed: ${project.title} — Loga ML`,
      message: text,
      project_title: project.title,
      live_url: liveUrlLabel,
    },
  });
}
