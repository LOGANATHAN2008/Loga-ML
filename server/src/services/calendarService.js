import { google } from 'googleapis';
import { env } from '../config/env.js';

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
      skipped: true,
    };
  }

  try {
    const response = await calendar.events.insert({
      calendarId: 'primary',
      conferenceDataVersion: 1,
      sendUpdates: 'all',
      requestBody: {
        summary: `Loga ML Consultation – ${customerName}`,
        description: `Booking ID: ${bookingId}\nProject Type: ${websiteType}\nNotes: ${description}`,
        start: {
          dateTime: slotStartIso,
          timeZone: 'Asia/Kolkata',
        },
        end: {
          dateTime: slotEndIso,
          timeZone: 'Asia/Kolkata',
        },
        attendees: [{ email: customerEmail, displayName: customerName }],
        conferenceData: {
          createRequest: {
            requestId: `lml-${bookingId}`,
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
      skipped: false,
    };
  } catch (err) {
    console.warn('[calendar] Google Meet creation failed:', err.message);
    return {
      meetLink: null,
      calendarEventId: null,
      error: err.message,
    };
  }
}

export async function deleteCalendarEvent(calendarEventId) {
  if (!calendarEventId) return;
  const calendar = getCalendarClient();
  if (!calendar) return;

  try {
    await calendar.events.delete({
      calendarId: 'primary',
      eventId: calendarEventId,
      sendUpdates: 'all',
    });
  } catch (err) {
    console.warn('[calendar] Failed to delete calendar event:', err.message);
  }
}
