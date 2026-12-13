import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  CarFront,
  CheckCircle2,
  Clock,
  KeyRound,
  MapPin,
  MessageSquare,
  XCircle,
} from 'lucide-react';
import { bookingsApi } from '../api/client';
import PaginationBar from './PaginationBar';

const BOOKING_BADGE = {
  PENDING: 'bg-amber-100 text-amber-900',
  CONFIRMED: 'bg-emerald-100 text-emerald-800',
  DECLINED: 'bg-red-100 text-red-800',
  CANCELLED: 'bg-slate-200 text-slate-700',
};

export default function PassengerBookingsSection({ onBookingUpdated }) {
  const [bookings, setBookings] = useState([]);
  const [bookingPage, setBookingPage] = useState(0);
  const [bookingMeta, setBookingMeta] = useState({ totalPages: 0, totalElements: 0 });
  const [smsInbox, setSmsInbox] = useState([]);
  const [smsPage, setSmsPage] = useState(0);
  const [smsMeta, setSmsMeta] = useState({ totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [cancellingId, setCancellingId] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [bRes, smsRes] = await Promise.all([
        bookingsApi.getMyBookings(bookingPage, 10),
        bookingsApi.getMySmsInbox(smsPage, 10),
      ]);
      setBookings(bRes.content || []);
      setBookingMeta({
        totalPages: bRes.totalPages || 0,
        totalElements: bRes.totalElements || 0,
      });
      setSmsInbox(smsRes.content || []);
      setSmsMeta({
        totalPages: smsRes.totalPages || 0,
        totalElements: smsRes.totalElements || 0,
      });
    } catch (err) {
      setError(err.message || 'Unable to load seat bookings.');
    } finally {
      setLoading(false);
    }
  }, [bookingPage, smsPage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Cancel this seat reservation and release your seat(s)?')) {
      return;
    }
    setCancellingId(bookingId);
    setError('');
    setFeedback('');
    try {
      await bookingsApi.cancelBooking(bookingId);
      setFeedback('Booking cancelled and reserved seat(s) released back to the ride.');
      await loadData();
      if (onBookingUpdated) onBookingUpdated();
    } catch (err) {
      setError(err.message || 'Could not cancel booking.');
    } finally {
      setCancellingId('');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
          <span>{feedback}</span>
        </div>
      )}

      <section className="space-y-3">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <BookmarkCheck className="h-5 w-5 text-cit-maroon" />
          My Seat Reservations
        </h3>

        {loading && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
            Loading your bookings...
          </div>
        )}

        {!loading && bookings.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            You have no seat reservations yet. Browse active routes under Find Campus Rides to book a seat.
          </div>
        )}

        {bookings.map((b) => {
          const canCancel =
            (b.status === 'PENDING' || b.status === 'CONFIRMED') &&
            b.rideStatus !== 'COMPLETED' &&
            b.rideStatus !== 'CANCELLED';

          return (
            <div
              key={b.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      BOOKING_BADGE[b.status] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Booking: {b.status}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    Trip: {b.rideStatus}
                  </span>
                  {b.boarded && (
                    <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-xs font-bold text-white">
                      Boarded & Verified
                    </span>
                  )}
                </div>

                <h4 className="text-base font-bold text-slate-900">
                  {b.originName} &rarr; {b.destinationCampus}
                </h4>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-amber-600" />
                    Pickup: <strong>{b.waypointName}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-cit-maroon" />
                    Departure: {new Date(b.departureTime).toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CarFront className="h-3.5 w-3.5 text-slate-500" />
                    Driver: {b.driverName} ({b.driverPhone}) · {b.vehicleSummary}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {b.status === 'CONFIRMED' && b.boardingCode && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-900 flex items-center justify-center gap-1">
                      <KeyRound className="h-3 w-3" />
                      Boarding Code
                    </p>
                    <p className="text-xl font-black tracking-widest text-cit-maroon font-mono">
                      {b.boardingCode}
                    </p>
                  </div>
                )}

                {canCancel && (
                  <button
                    type="button"
                    disabled={cancellingId === b.id}
                    onClick={() => handleCancel(b.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    {cancellingId === b.id ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                )}
              </div>
            </div>
          );
        })}

        <PaginationBar
          page={bookingPage}
          totalPages={bookingMeta.totalPages}
          totalElements={bookingMeta.totalElements}
          onPageChange={setBookingPage}
        />
      </section>

      {/* Automated SMS Notifications Log */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-cit-maroon" />
          SMS Trip Alerts Inbox
        </h3>
        {smsInbox.length === 0 ? (
          <p className="text-xs text-slate-500">
            No SMS alerts received yet. Alerts are dispatched automatically when your seat is confirmed, 15 minutes before departure, and upon arrival.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {smsInbox.map((sms) => (
              <div key={sms.id} className="py-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-cit-maroon">{sms.triggerEvent}</span>
                  <span className="text-slate-400">
                    {new Date(sms.createdAt).toLocaleString()} · {sms.deliveryStatus}
                  </span>
                </div>
                <p className="mt-1 text-slate-700">{sms.message}</p>
              </div>
            ))}
          </div>
        )}
        <PaginationBar
          page={smsPage}
          totalPages={smsMeta.totalPages}
          totalElements={smsMeta.totalElements}
          onPageChange={setSmsPage}
        />
      </section>
    </div>
  );
}
