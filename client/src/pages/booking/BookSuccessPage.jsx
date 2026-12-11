import { CalendarPlus, CheckCircle2, Copy, Download, MailCheck, Share2, Video } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useDoc } from '../../hooks/useFirestore';
import { usePageMeta } from '../../hooks/usePageMeta';
import { fetchBooking } from '../../services/api';
import { buildBookingShareText, buildWhatsAppSendUrl, formatIST } from '../../utils/format';

export default function BookSuccessPage() {
  const { code } = useParams();
  usePageMeta({
    title: 'Consultation Confirmed',
    description: 'Consultation confirmation details for Loga ML.',
    canonicalPath: `/book/success/${code}`,
    robots: 'noindex,nofollow',
  });
  const { state } = useLocation();
  const { firebaseUser, loading: authLoading, getToken } = useAuth();
  const [booking, setBooking] = useState(state?.booking || null);
  const [loading, setLoading] = useState(!state?.booking);
  const { data: liveBooking } = useDoc(firebaseUser && code ? `bookings/${code}` : null);

  useEffect(() => {
    if (liveBooking?.id) {
      setBooking((prev) => ({ ...(prev || {}), ...liveBooking }));
      setLoading(false);
    }
  }, [liveBooking]);

  useEffect(() => {
    if (booking || authLoading) return;
    if (!firebaseUser) {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        const res = await fetchBooking(code, token);
        if (active) setBooking(res.data);
      } catch (err) {
        if (active) toast.error(err.message || 'Unable to load booking.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [booking, authLoading, firebaseUser, code, getToken]);

  const copyId = async () => {
    await navigator.clipboard.writeText(code);
    toast.success('Booking ID copied!');
  };

  if (loading) {
    return (
      <section className="section-luxury container-luxury max-w-2xl">
        <div className="rounded-card border border-blue-200 bg-white p-10 animate-pulse h-64" />
      </section>
    );
  }

  const startIso = booking?.slotStart
    ? new Date(booking.slotStart).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
    : '';
  const endIso = booking?.slotEnd
    ? new Date(booking.slotEnd).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
    : '';
  const googleCalUrl = startIso
    ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
        `Loga ML Consultation (${code})`
      )}&dates=${startIso}/${endIso}${
        booking?.meetLink ? `&location=${encodeURIComponent(booking.meetLink)}` : ''
      }&details=${encodeURIComponent(
        `Booking ID: ${code}${booking?.meetLink ? `\nGoogle Meet: ${booking.meetLink}` : ''}`
      )}`
    : '#';

  const handleDownloadIcs = () => {
    if (!startIso || !endIso) return;
    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Loga ML//Consultation Booking//EN',
      'BEGIN:VEVENT',
      `UID:${code}@loganathanm.in`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')}`,
      `DTSTART:${startIso}`,
      `DTEND:${endIso}`,
      `SUMMARY:Loga ML Consultation (${code})`,
      `DESCRIPTION:Booking ID: ${code}${booking?.meetLink ? `\\nGoogle Meet: ${booking.meetLink}` : ''}`,
      booking?.meetLink ? `LOCATION:${booking.meetLink}` : 'LOCATION:Online Consultation',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `LogaML-Booking-${code}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="section-luxury">
      <div className="container-luxury max-w-2xl">
        <div className="rounded-card border border-blue-200 bg-white p-8 sm:p-10 text-center shadow-gold-glow">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={36} />
          </div>
          <h1 className="font-heading text-3xl font-bold text-slate-900">Consultation Confirmed!</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your slot is reserved
            {firebaseUser ? ` and saved to your client account (${firebaseUser.email})` : ''}.
          </p>

          {booking?.emailDelivery?.sent ? (
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-semibold text-emerald-700">
              <MailCheck size={14} aria-hidden="true" />
              <span>Confirmation email sent to {booking.email}</span>
            </div>
          ) : booking ? (
            <p className="mt-3 text-xs font-medium text-blue-700">
              Your consultation receipt &amp; calendar invite (.ics) are ready below.
            </p>
          ) : null}

          <div className="mt-6 inline-flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3">
            <span className="font-heading text-lg font-bold text-blue-700">{code}</span>
            <button
              type="button"
              onClick={copyId}
              aria-label="Copy Booking ID"
              className="rounded-lg p-1.5 text-slate-500 hover:text-blue-600"
            >
              <Copy size={16} />
            </button>
          </div>

          {booking && (
            <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/60 p-5 text-left text-sm space-y-2.5">
              <p>
                <span className="text-slate-600">Scheduled (IST): </span>
                <strong className="text-slate-900">{formatIST(booking.slotStart)}</strong>
              </p>
              <p>
                <span className="text-slate-600">Project Type: </span>
                <strong className="text-slate-900">{booking.websiteType}</strong>
              </p>
              <div>
                <span className="text-slate-600">Google Meet: </span>
                {booking.meetLink ? (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <a
                      href={booking.meetLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-btn bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <Video size={14} />
                      <span>Join Google Meet</span>
                    </a>
                    <span className="text-xs font-mono text-slate-700 break-all">
                      {booking.meetLink}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(booking.meetLink);
                        toast.success('Google Meet link copied!');
                      }}
                      className="rounded border border-blue-200 bg-white px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
                    >
                      Copy Link
                    </button>
                  </div>
                ) : (
                  <span className="text-slate-600">
                    Link will appear here automatically once Admin generates / connects Google Calendar.
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {startIso && (
              <>
                <a
                  href={googleCalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold-outline min-h-[44px] gap-2"
                >
                  <CalendarPlus size={16} />
                  <span>Add to Google Calendar</span>
                </a>
                <button
                  type="button"
                  onClick={handleDownloadIcs}
                  className="btn-gold-outline min-h-[44px] gap-2"
                >
                  <Download size={16} />
                  <span>Download Invite (.ics)</span>
                </button>
              </>
            )}
            <a
              href={buildWhatsAppSendUrl(
                '',
                buildBookingShareText(
                  booking || { id: code, name: '', email: '', phone: '', websiteType: '' }
                )
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold-outline min-h-[44px] gap-2"
            >
              <Share2 size={16} />
              <span>Share via WhatsApp</span>
            </a>
            <Link
              to={firebaseUser ? '/dashboard/bookings' : '/'}
              className="btn-gold min-h-[44px]"
            >
              {firebaseUser ? 'View My Consultations' : 'Back to Home'}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
