import { google } from 'googleapis';
import { env } from '../config/env.js';
import { db } from '../config/firebase.js';

function getCalendarClient() {
  if (!env.google.clientId || !env.google.clientSecret || !env.google.refreshToken) {
    return null;
  }

  const oauth2Client = new google.auth.OAuth2(
    env.google.clientId,
    env.google.clientSecret
  );
  oauth2Client.setCredentials({ refresh_token: env.google.refreshToken });
  return google.calendar({ version: 'v3', auth: oauth2Client });
}

async function resolveCalendarId() {
  try {
    const snap = await db.doc('settings/integrations').get();
    const configured = snap.exists ? snap.data()?.googleCalendarId : '';
    return String(configured || '').trim() || 'primary';
  } catch {
    return 'primary';
  }
}

export async function createConsultationMeetEvent({
  bookingId,
  customerName,
  customerEmail,
  websiteType,
  description,
  slotStartIso,
  slotEndIso,
}) {
  const calendar = getCalendarClient();
  if (!calendar) {
    return {
      meetLink: null,
      calendarEventId: null,
      calendarHtmlLink: null,
      skipped: true,
    };
  }

  try {
    const calendarId = await resolveCalendarId();
    const attendees = [];
    if (customerEmail) {
      attendees.push({ email: customerEmail, displayName: customerName });
    }
    if (
      env.admin.email &&
      env.admin.email.toLowerCase() !== String(customerEmail || '').toLowerCase()
    ) {
      attendees.push({ email: env.admin.email, displayName: env.admin.name || 'Loganathan M' });
    }

    const response = await calendar.events.insert({
      calendarId,
      conferenceDataVersion: 1,
      sendUpdates: 'all',
      requestBody: {
        summary: `Loga ML Consultation – ${customerName} (${bookingId})`,
        description: `Booking ID: ${bookingId}\nProject Type: ${websiteType}\nNotes: ${description}`,
        start: {
          dateTime: slotStartIso,
          timeZone: 'Asia/Kolkata',
        },
        end: {
          dateTime: slotEndIso,
          timeZone: 'Asia/Kolkata',
        },
        attendees,
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 60 },
            { method: 'popup', minutes: 15 },
          ],
        },
        conferenceData: {
          createRequest: {
            requestId: `lml-${bookingId}-${Date.now()}`,
            conferenceSolutionKey: { type: 'hangoutsMeet' },
          },
        },
      },
    });

    const event = response.data;
    const meetLink =
      event.hangoutLink ||
      event.conferenceData?.entryPoints?.find((ep) => ep.entryPointType === 'video')?.uri ||
      null;

    return {
      meetLink,
      calendarEventId: event.id || null,
      calendarHtmlLink: event.htmlLink || null,
      skipped: false,
    };
  } catch (err) {
    console.warn('[calendar] Google Meet creation failed:', err.message);
    return {
      meetLink: null,
      calendarEventId: null,
      calendarHtmlLink: null,
      error: err.message,
    };
  }
}

export async function deleteCalendarEvent(calendarEventId) {
  if (!calendarEventId) return;
  const calendar = getCalendarClient();
  if (!calendar) return;

  try {
    const calendarId = await resolveCalendarId();
    await calendar.events.delete({
      calendarId,
      eventId: calendarEventId,
      sendUpdates: 'all',
    });
  } catch (err) {
    console.warn('[calendar] Failed to delete calendar event:', err.message);
  }
}
