import { collection, limit, query, where } from 'firebase/firestore';
import { Calendar, CalendarPlus, Copy, Share2, Video, XCircle } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useCollection } from '../../hooks/useFirestore';
import { cancelBooking } from '../../services/api';
import { buildBookingShareText, buildWhatsAppSendUrl, formatIST } from '../../utils/format';

export default function CustomerBookingsPage() {
  const { firebaseUser, getToken } = useAuth();
  const uid = firebaseUser?.uid;
  const [tab, setTab] = useState('upcoming');
  const [cancellingId, setCancellingId] = useState(null);

  const { items: rawBookings, loading } = useCollection(
    () => (uid ? query(collection(db, 'bookings'), where('userId', '==', uid), limit(50)) : null),
    [uid]
  );

  const bookings = [...rawBookings].sort(
    (a, b) => new Date(b.slotStart || 0) - new Date(a.slotStart || 0)
  );

  const now = Date.now();
  const filtered = bookings.filter((b) => {
    const startMs = new Date(b.slotStart).getTime();
    if (tab === 'upcoming') return b.status === 'confirmed' && startMs >= now;
    return b.status !== 'confirmed' || startMs < now;
  });

  const handleCancel = async (bookingId) => {
    const reason = window.prompt('Optional cancellation reason:') ?? '';
    setCancellingId(bookingId);
    try {
      const token = await getToken();
      await cancelBooking(bookingId, reason, token);
      toast.success('Booking cancelled and slot released.');
    } catch (err) {
      toast.error(err.message || 'Unable to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <DashboardLayout title="My Consultations">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          {['upcoming', 'past'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`min-h-[44px] rounded-btn px-4 text-sm font-medium capitalize ${
                tab === t
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'border border-blue-200 bg-white text-slate-600 hover:text-blue-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <Link to="/book" className="btn-gold min-h-[44px]">
          Book New Consultation
        </Link>
      </div>

      {loading ? (
        <div className="h-36 rounded-card border border-blue-200 bg-white animate-pulse" />
      ) : filtered.length === 0 ? (
        <div className="rounded-card border border-blue-200 bg-white p-8 text-center shadow-card">
          <Calendar size={28} className="mx-auto mb-3 text-blue-600" />
          <p className="font-heading text-base font-semibold text-slate-900">
            No {tab} consultations
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((booking) => (
            <article
              key={booking.id}
              className="card-luxury p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <span className="font-heading text-sm font-bold text-blue-700">
                    {booking.id}
                  </span>
                  <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] uppercase font-medium text-blue-700">
                    {booking.status}
                  </span>
                </div>
                <p className="font-heading text-base font-semibold text-slate-900">
                  {booking.websiteType}
                </p>
                <p className="text-xs text-slate-600 mt-1">{formatIST(booking.slotStart)}</p>
                {booking.meetLink && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-blue-700 break-all">{booking.meetLink}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(booking.meetLink);
                        toast.success('Meet link copied!');
                      }}
                      className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700"
                    >
                      <Copy size={11} /> Copy
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                {booking.status === 'confirmed' && booking.meetLink && (
                  <a
                    href={booking.meetLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-gold min-h-[42px] px-4 text-xs gap-1.5"
                  >
                    <Video size={15} />
                    <span>Join Meet</span>
                  </a>
                )}
                {booking.status === 'confirmed' && booking.slotStart && (
                  <>
                    <a
                      href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
                        `Loga ML Consultation (${booking.id})`
                      )}&dates=${new Date(booking.slotStart)
                        .toISOString()
                        .replace(/[-:]/g, '')
                        .replace(/\.\d{3}Z$/, 'Z')}/${new Date(
                        booking.slotEnd || new Date(booking.slotStart).getTime() + 30 * 60 * 1000
                      )
                        .toISOString()
                        .replace(/[-:]/g, '')
                        .replace(/\.\d{3}Z$/, 'Z')}${
                        booking.meetLink ? `&location=${encodeURIComponent(booking.meetLink)}` : ''
                      }&details=${encodeURIComponent(
                        `Booking ID: ${booking.id}${booking.meetLink ? `\nGoogle Meet: ${booking.meetLink}` : ''}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-gold-outline min-h-[42px] px-4 text-xs gap-1.5"
                    >
                      <CalendarPlus size={15} />
                      <span>Add to Calendar</span>
                    </a>
                    <a
                      href={buildWhatsAppSendUrl('', buildBookingShareText(booking))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-gold-outline min-h-[42px] px-4 text-xs gap-1.5"
                    >
                      <Share2 size={15} />
                      <span>Share WhatsApp</span>
                    </a>
                  </>
                )}
                {booking.status === 'confirmed' && (
                  <>
                    <Link to="/book" className="btn-gold-outline min-h-[42px] px-4 text-xs">
                      Reschedule
                    </Link>
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-btn border border-red-200 bg-red-50 px-4 text-xs font-medium text-red-600 hover:bg-red-100"
                    >
                      <XCircle size={15} />
                      <span>{cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}</span>
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
