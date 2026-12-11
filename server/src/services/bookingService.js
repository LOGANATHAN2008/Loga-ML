import crypto from 'crypto';
import { FieldPath } from 'firebase-admin/firestore';
import { db, FieldValue, Timestamp } from '../config/firebase.js';
import { AppError } from '../utils/errors.js';
import { serializeDoc } from '../utils/firestore.js';
import { createConsultationMeetEvent, deleteCalendarEvent } from './calendarService.js';
import { sendBookingCancellationEmails, sendBookingEmails } from './emailService.js';
import { notifyAdmins, notifyUser } from './notificationService.js';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MIN_LEAD_MS = 2 * 60 * 60 * 1000; // 2 hours

function toIstDateString(dateObj) {
  const ist = new Date(dateObj.getTime() + IST_OFFSET_MS);
  return ist.toISOString().slice(0, 10);
}

function getIstWeekday(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function parseHHmm(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function formatHHmm(totalMinutes) {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const m = String(totalMinutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function istToUtcDate(dateStr, minutesFromMidnight) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utcMidnight = Date.UTC(y, m - 1, d, 0, 0, 0);
  return new Date(utcMidnight + minutesFromMidnight * 60 * 1000 - IST_OFFSET_MS);
}

function formatSlotId(dateStr, minutesFromMidnight) {
  const compactDate = dateStr.replace(/-/g, '');
  const hhmm = formatHHmm(minutesFromMidnight).replace(':', '');
  return `${compactDate}-${hhmm}`;
}

function formatIstLabel(utcDate) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(utcDate);
}

function parseSlotId(slotId) {
  const match = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})$/.exec(slotId);
  if (!match) return null;
  const [, yyyy, mm, dd, hh, min] = match;
  const dateStr = `${yyyy}-${mm}-${dd}`;
  const minutes = Number(hh) * 60 + Number(min);
  return { dateStr, minutes };
}

async function getAvailabilitySettings() {
  const snap = await db.doc('settings/availability').get();
  if (!snap.exists) {
    return {
      weekly: {
        1: { start: '10:00', end: '18:00' },
        2: { start: '10:00', end: '18:00' },
        3: { start: '10:00', end: '18:00' },
        4: { start: '10:00', end: '18:00' },
        5: { start: '10:00', end: '18:00' },
        6: { start: '10:00', end: '18:00' },
      },
      slotMinutes: 30,
      blockedDates: [],
    };
  }
  return snap.data();
}

export async function getAvailableSlots(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new AppError('Invalid date format. Use YYYY-MM-DD.', 400, 'INVALID_DATE');
  }

  const todayIst = toIstDateString(new Date());
  if (dateStr < todayIst) {
    return { date: dateStr, slots: [] };
  }

  const settings = await getAvailabilitySettings();
  const blocked = new Set(settings.blockedDates || []);
  if (blocked.has(dateStr)) {
    return { date: dateStr, slots: [] };
  }

  const weekday = String(getIstWeekday(dateStr));
  const dayRule = settings.weekly?.[weekday];
  if (!dayRule || !dayRule.start || !dayRule.end) {
    return { date: dateStr, slots: [] };
  }

  const slotMinutes = Number(settings.slotMinutes || 30);
  const startMin = parseHHmm(dayRule.start);
  const endMin = parseHHmm(dayRule.end);
  const compactDate = dateStr.replace(/-/g, '');

  const takenSnap = await db
    .collection('slots')
    .where(FieldPath.documentId(), '>=', `${compactDate}-0000`)
    .where(FieldPath.documentId(), '<=', `${compactDate}-2359`)
    .get();

  const takenIds = new Set(takenSnap.docs.map((d) => d.id));
  const minAllowedMs = Date.now() + MIN_LEAD_MS;
  const slots = [];

  for (let mins = startMin; mins + slotMinutes <= endMin; mins += slotMinutes) {
    const slotId = formatSlotId(dateStr, mins);
    if (takenIds.has(slotId)) continue;

    const startUtc = istToUtcDate(dateStr, mins);
    if (startUtc.getTime() < minAllowedMs) continue;

    const endUtc = new Date(startUtc.getTime() + slotMinutes * 60 * 1000);
    const time24 = formatHHmm(mins);
    const hour = Math.floor(mins / 60);
    const minute = String(mins % 60).padStart(2, '0');
    const period = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;

    slots.push({
      slotId,
      timeIst: time24,
      label: `${hour12}:${minute} ${period} IST`,
      slotStartUtc: startUtc.toISOString(),
      slotEndUtc: endUtc.toISOString(),
    });
  }

  return { date: dateStr, slots };
}

export async function createBooking({ payload, user }) {
  if (!user?.uid) {
    throw new AppError('Please sign in to book a consultation.', 401, 'UNAUTHORIZED');
  }

  const parsedSlot = parseSlotId(payload.slotId);
  if (!parsedSlot) {
    throw new AppError('Invalid consultation slot identifier.', 400, 'INVALID_SLOT');
  }

  const settings = await getAvailabilitySettings();
  const slotMinutes = Number(settings.slotMinutes || 30);
  const blocked = new Set(settings.blockedDates || []);
  const weekday = String(getIstWeekday(parsedSlot.dateStr));
  const dayRule = settings.weekly?.[weekday];

  if (
    blocked.has(parsedSlot.dateStr) ||
    !dayRule ||
    parsedSlot.minutes < parseHHmm(dayRule.start) ||
    parsedSlot.minutes + slotMinutes > parseHHmm(dayRule.end) ||
    (parsedSlot.minutes - parseHHmm(dayRule.start)) % slotMinutes !== 0
  ) {
    throw new AppError('Selected slot is outside available hours.', 400, 'SLOT_UNAVAILABLE');
  }

  const slotStartUtc = istToUtcDate(parsedSlot.dateStr, parsedSlot.minutes);
  const slotEndUtc = new Date(slotStartUtc.getTime() + slotMinutes * 60 * 1000);

  if (slotStartUtc.getTime() < Date.now() + MIN_LEAD_MS) {
    throw new AppError(
      'Consultations must be booked at least 2 hours in advance.',
      400,
      'SLOT_TOO_SOON'
    );
  }

  const yyMmDd = parsedSlot.dateStr.replace(/-/g, '').slice(2);
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const bookingId = `LML-${yyMmDd}-${suffix}`;

  const bookingDoc = {
    userId: user.uid,
    name: payload.name.trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    company: payload.company?.trim() || '',
    websiteOrInstagram: payload.websiteOrInstagram?.trim() || '',
    websiteType: payload.websiteType,
    description: payload.description.trim(),
    features: payload.features || [],
    budgetRange: payload.budgetRange,
    referenceUrl: payload.referenceUrl?.trim() || '',
    slotId: payload.slotId,
    slotStart: Timestamp.fromDate(slotStartUtc),
    slotEnd: Timestamp.fromDate(slotEndUtc),
    meetLink: null,
    calendarEventId: null,
    status: 'confirmed',
    cancelReason: '',
    termsVersion: payload.termsVersion || '1.0',
    privacyVersion: payload.privacyVersion || '1.0',
    consentAt: FieldValue.serverTimestamp(),
    createdAt: FieldValue.serverTimestamp(),
  };

  await db.runTransaction(async (tx) => {
    const slotRef = db.doc(`slots/${payload.slotId}`);
    if ((await tx.get(slotRef)).exists) {
      throw new AppError('Slot just got taken', 409, 'SLOT_TAKEN');
    }
    tx.create(slotRef, { bookingId, createdAt: FieldValue.serverTimestamp() });
    tx.create(db.doc(`bookings/${bookingId}`), bookingDoc);
  });

  const meetResult = await createConsultationMeetEvent({
    bookingId,
    customerName: bookingDoc.name,
    customerEmail: bookingDoc.email,
    websiteType: bookingDoc.websiteType,
    description: bookingDoc.description,
    slotStartIso: slotStartUtc.toISOString(),
    slotEndIso: slotEndUtc.toISOString(),
  });

  if (meetResult.meetLink || meetResult.calendarEventId) {
    await db.doc(`bookings/${bookingId}`).update({
      meetLink: meetResult.meetLink,
      calendarEventId: meetResult.calendarEventId,
      calendarHtmlLink: meetResult.calendarHtmlLink || null,
    });
  }

  const slotStartIstLabel = formatIstLabel(slotStartUtc);

  const profileBackfillPromise = (async () => {
    if (!user?.uid) return;
    const profileRef = db.doc(`users/${user.uid}`);
    const profileSnap = await profileRef.get();
    if (profileSnap.exists) {
      const existing = profileSnap.data();
      const updates = {};
      if (!existing.phone && bookingDoc.phone) updates.phone = bookingDoc.phone;
      if (!existing.company && bookingDoc.company) updates.company = bookingDoc.company;
      if (!existing.websiteOrInstagram && bookingDoc.websiteOrInstagram) {
        updates.websiteOrInstagram = bookingDoc.websiteOrInstagram;
      }
      if (Object.keys(updates).length > 0) {
        updates.updatedAt = FieldValue.serverTimestamp();
        await profileRef.update(updates);
      }
      if (!existing.legal) {
        await profileRef.update({
          legal: {
            termsVersion: payload.termsVersion || '1.0',
            privacyVersion: payload.privacyVersion || '1.0',
            acceptedAt: FieldValue.serverTimestamp(),
          },
        });
      }
    }
  })();

  const [emailResult] = await Promise.allSettled([
    sendBookingEmails({
      booking: {
        bookingId,
        ...bookingDoc,
        meetLink: meetResult.meetLink,
        slotStartIso: slotStartUtc.toISOString(),
        slotEndIso: slotEndUtc.toISOString(),
      },
      slotStartIstLabel,
    }),
    notifyAdmins({
      type: 'booking_created',
      eventKey: 'newBooking',
      title: `New Consultation: ${bookingDoc.name}`,
      body: `${bookingId} on ${slotStartIstLabel}${
        meetResult.meetLink ? ` • Meet: ${meetResult.meetLink}` : ' (Connect Google Calendar for auto Meet link)'
      }`,
      link: '/admin?tab=bookings',
    }),
    user?.uid
      ? notifyUser({
          userId: user.uid,
          type: 'booking_confirmed',
          title: `Consultation Confirmed (${bookingId})`,
          body: `Scheduled for ${slotStartIstLabel}.${
            meetResult.meetLink ? ` Meet: ${meetResult.meetLink}` : ''
          }`,
          link: '/dashboard/bookings',
        })
      : Promise.resolve(),
    profileBackfillPromise,
  ]);

  const emailDelivery =
    emailResult.status === 'fulfilled'
      ? emailResult.value
      : { sent: false, provider: null, reason: emailResult.reason?.message || 'email_failed' };

  const savedSnap = await db.doc(`bookings/${bookingId}`).get();
  return {
    ...serializeDoc(savedSnap),
    emailDelivery,
  };
}

export async function getBookingById({ bookingId, user }) {
  const snap = await db.doc(`bookings/${bookingId}`).get();
  if (!snap.exists) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }
  const data = snap.data();
  if (!user || (user.role !== 'admin' && data.userId !== user.uid)) {
    throw new AppError('You do not have permission to view this booking.', 403, 'FORBIDDEN');
  }
  return serializeDoc(snap);
}

export async function cancelBooking({ bookingId, user, reason }) {
  const bookingRef = db.doc(`bookings/${bookingId}`);
  const snap = await bookingRef.get();
  if (!snap.exists) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }
  const booking = snap.data();

  const isAdmin = user.role === 'admin';
  if (!isAdmin && booking.userId !== user.uid) {
    throw new AppError('You cannot cancel this booking.', 403, 'FORBIDDEN');
  }

  if (booking.status === 'cancelled') {
    return serializeDoc(snap);
  }

  const slotStartDate = booking.slotStart.toDate();
  if (!isAdmin && slotStartDate.getTime() - Date.now() < MIN_LEAD_MS) {
    throw new AppError(
      'Bookings can only be cancelled at least 2 hours before the scheduled slot.',
      400,
      'CANCELLATION_WINDOW_CLOSED'
    );
  }

  await db.runTransaction(async (tx) => {
    const fresh = await tx.get(bookingRef);
    if (!fresh.exists) {
      throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
    }
    if (booking.slotId) {
      tx.delete(db.doc(`slots/${booking.slotId}`));
    }
    tx.update(bookingRef, {
      status: 'cancelled',
      cancelReason: reason?.trim() || 'Cancelled by user',
    });
  });

  if (booking.calendarEventId) {
    await deleteCalendarEvent(booking.calendarEventId);
  }

  const slotStartIstLabel = formatIstLabel(slotStartDate);
  await sendBookingCancellationEmails({
    booking: { bookingId, ...booking },
    slotStartIstLabel,
    reason,
  });

  await notifyAdmins({
    type: 'booking_cancelled',
    title: `Booking Cancelled: ${bookingId}`,
    body: `${booking.name} (${slotStartIstLabel})`,
    link: '/admin?tab=bookings',
  });

  const updated = await bookingRef.get();
  return serializeDoc(updated);
}

export async function attachOrGenerateMeetLink({ bookingId, customMeetLink = '' }) {
  const bookingRef = db.doc(`bookings/${bookingId}`);
  const snap = await bookingRef.get();
  if (!snap.exists) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }
  const booking = snap.data();
  const cleanCustom = String(customMeetLink || '').trim();

  let meetLink = cleanCustom;
  let calendarEventId = booking.calendarEventId || null;
  let calendarHtmlLink = booking.calendarHtmlLink || null;

  if (!meetLink) {
    const slotStartDate = booking.slotStart?.toDate ? booking.slotStart.toDate() : new Date(booking.slotStart);
    const slotEndDate = booking.slotEnd?.toDate
      ? booking.slotEnd.toDate()
      : new Date(slotStartDate.getTime() + 30 * 60 * 1000);

    const meetResult = await createConsultationMeetEvent({
      bookingId,
      customerName: booking.name,
      customerEmail: booking.email,
      websiteType: booking.websiteType,
      description: booking.description,
      slotStartIso: slotStartDate.toISOString(),
      slotEndIso: slotEndDate.toISOString(),
    });

    if (meetResult.skipped) {
      throw new AppError(
        'Google Calendar OAuth credentials (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN) are not configured on server. Configure them or paste a Google Meet link manually.',
        400,
        'GOOGLE_NOT_CONFIGURED'
      );
    }
    if (!meetResult.meetLink) {
      throw new AppError(
        meetResult.error || 'Google Calendar did not return a Meet link.',
        502,
        'MEET_GENERATION_FAILED'
      );
    }
    meetLink = meetResult.meetLink;
    calendarEventId = meetResult.calendarEventId || calendarEventId;
    calendarHtmlLink = meetResult.calendarHtmlLink || calendarHtmlLink;
  }

  await bookingRef.update({
    meetLink,
    calendarEventId,
    calendarHtmlLink,
  });

  if (booking.userId) {
    await notifyUser({
      userId: booking.userId,
      type: 'booking_meet_ready',
      title: `Google Meet Ready (${bookingId})`,
      body: `Join link: ${meetLink}`,
      link: `/book/success/${bookingId}`,
    }).catch(() => {});
  }

  const fresh = await bookingRef.get();
  return serializeDoc(fresh);
}
