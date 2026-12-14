import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  List,
  Star,
  User,
  XCircle,
} from 'lucide-react';
import { BOOKING_STATUS } from '../config/constants';
import { useSkillSwap } from '../context/SkillSwapContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDateOnly, formatTimeOnly } from '../utils/formatters';
import { calculateCancellationRefund, formatDurationUntil } from '../utils/skillSwapEngine';

function StatusBadge({ status }) {
  if (status === BOOKING_STATUS.BOOKED) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
        <Clock className="h-3 w-3" /> Booked
      </span>
    );
  }
  if (status === BOOKING_STATUS.COMPLETED) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" /> Completed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
      <XCircle className="h-3 w-3" /> Cancelled
    </span>
  );
}

function SessionRatingControl({ booking }) {
  const { rateBooking } = useSkillSwap();
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  if (booking.rated) {
    return (
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs dark:border-emerald-800/70 dark:bg-emerald-950/30">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-emerald-900 dark:text-emerald-200">
            Your Rating:
          </span>
          <div className="flex items-center gap-0.5 text-amber-500">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`h-4 w-4 ${n <= booking.ratingValue ? 'fill-amber-400' : 'text-slate-300 dark:text-slate-600'}`}
              />
            ))}
          </div>
          <span className="font-bold text-slate-700 dark:text-slate-200">
            ({booking.ratingValue}/5)
          </span>
        </div>
        {booking.ratingComment && (
          <span className="italic text-slate-600 dark:text-slate-300">
            &ldquo;{booking.ratingComment}&rdquo;
          </span>
        )}
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = rateBooking(booking.id, stars, comment);
    if (!res.ok) {
      setError(res.error);
    } else {
      setError('');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-3.5 dark:border-indigo-900 dark:bg-indigo-950/30"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-900 dark:text-white">
          Rate this completed session
        </span>
        <div className="flex items-center gap-1" role="group" aria-label="Select star rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setStars(n)}
              aria-label={`Rate ${n} star${n > 1 ? 's' : ''}`}
              className="rounded-md p-0.5 transition hover:scale-110"
            >
              <Star
                className={`h-5 w-5 ${
                  n <= stars
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-300 dark:text-slate-600'
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Optional feedback for your mentor..."
          className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        <button
          type="submit"
          className="rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-700"
        >
          Submit Rating
        </button>
      </div>

      {error && (
        <p className="mt-2 flex items-center gap-1 text-xs font-medium text-rose-600">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      )}
    </form>
  );
}

export default function MySessions() {
  const { state, now, activeMember, cancelBooking } = useSkillSwap();
  const [cancelTarget, setCancelTarget] = useState(null);
  const [upcomingView, setUpcomingView] = useState('list');

  const memberBookings = state.bookings
    .filter((b) => b.learnerId === activeMember.id)
    .sort((a, b) => a.startTime - b.startTime);

  const upcoming = memberBookings.filter((b) => b.status === BOOKING_STATUS.BOOKED);
  const completed = memberBookings
    .filter((b) => b.status === BOOKING_STATUS.COMPLETED)
    .sort((a, b) => (b.completedAt || b.startTime) - (a.completedAt || a.startTime));
  const cancelled = memberBookings
    .filter((b) => b.status === BOOKING_STATUS.CANCELLED)
    .sort((a, b) => (b.cancelledAt || b.startTime) - (a.cancelledAt || a.startTime));

  const refundPreview = cancelTarget ? calculateCancellationRefund(cancelTarget, now) : null;

  const renderBookingCard = (booking) => {
    const isBooked = booking.status === BOOKING_STATUS.BOOKED;
    const isCompleted = booking.status === BOOKING_STATUS.COMPLETED;
    const refundInfo = isBooked ? calculateCancellationRefund(booking, now) : null;

    return (
      <div
        key={booking.id}
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {booking.id}
              </span>
              <StatusBadge status={booking.status} />
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {booking.category}
              </span>
            </div>

            <h3 className="mt-2.5 font-display text-lg font-bold text-slate-900 dark:text-white">
              {booking.skillTitle}
            </h3>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-slate-400" />
                Mentor: <strong className="text-slate-800 dark:text-slate-200">{booking.mentorName}</strong>
              </span>
              <span>
                Date: <strong className="text-slate-800 dark:text-slate-200">{formatDateOnly(booking.startTime)}</strong>
              </span>
              <span>
                Time: <strong className="text-slate-800 dark:text-slate-200">{formatTimeOnly(booking.startTime)}</strong>
              </span>
              <span>
                Duration: <strong className="text-slate-800 dark:text-slate-200">{booking.duration} min</strong>
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400">
                <Coins className="h-3.5 w-3.5" /> {booking.creditCost} Credits
              </span>
            </div>
          </div>

          {isBooked && refundInfo && (
            <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
              <span
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  refundInfo.isFullRefund
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                }`}
              >
                {refundInfo.timeUntilStart > 0
                  ? `${formatDurationUntil(refundInfo.timeUntilStart)} until start · ${refundInfo.percentage}% refund (${refundInfo.refundAmount} cr)`
                  : `Started · 50% refund (${refundInfo.refundAmount} cr)`}
              </span>
              <button
                type="button"
                onClick={() => setCancelTarget(booking)}
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950"
              >
                Cancel Session
              </button>
            </div>
          )}

          {booking.status === BOOKING_STATUS.CANCELLED && (
            <div className="shrink-0 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Refunded: +{booking.refundAmount} Cr
            </div>
          )}
        </div>

        {isCompleted && <SessionRatingControl booking={booking} />}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4E6] px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
            <CalendarCheck className="h-3.5 w-3.5 text-amber-500" /> Learner Schedule
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-[#27235C] sm:text-3xl dark:text-white">
            My <span className="text-amber-500">Sessions</span> ({activeMember.name})
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Active booking cap: <strong className="text-[#27235C] dark:text-white">{upcoming.length}/3</strong>. Cancel ≥ 2 hours ahead for a 100% refund, or &lt; 2 hours for 50% rounded down.
          </p>
        </div>

        <Link
          to="/marketplace"
          className="inline-flex items-center gap-2 self-start rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-xs font-bold text-white shadow-sm shadow-amber-500/20 transition hover:brightness-105"
        >
          <Compass className="h-4 w-4" /> Book Another Skill
        </Link>
      </div>

      {/* Section 1: Upcoming Sessions */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Upcoming Sessions
            </h2>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {upcoming.length}
            </span>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setUpcomingView('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition ${
                upcomingView === 'list'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setUpcomingView('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition ${
                upcomingView === 'calendar'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" /> 7-Day Calendar
            </button>
          </div>
        </div>

        {upcoming.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            No upcoming booked sessions. Visit the Skill Marketplace to reserve a slot.
          </div>
        ) : upcomingView === 'calendar' ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {Array.from({ length: 7 }, (_, i) => {
              const dayDate = new Date(now + i * 86400000);
              const dayKey = dayDate.toDateString();
              const daySessions = upcoming.filter(
                (b) => new Date(b.startTime).toDateString() === dayKey
              );
              return (
                <div
                  key={dayKey}
                  className="flex min-h-[140px] flex-col rounded-2xl border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="border-b border-slate-100 pb-2 text-xs dark:border-slate-800">
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      {dayDate.toLocaleDateString([], { weekday: 'short' })}
                    </span>
                    <p className="text-[11px] text-slate-500">
                      {dayDate.toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  <div className="mt-2 flex-1 space-y-2">
                    {daySessions.length === 0 ? (
                      <p className="text-[11px] text-slate-400">Open</p>
                    ) : (
                      daySessions.map((b) => (
                        <div
                          key={b.id}
                          className="rounded-xl bg-indigo-50 p-2 text-[11px] dark:bg-indigo-950/60"
                        >
                          <p className="font-bold text-indigo-950 dark:text-indigo-100">
                            {formatTimeOnly(b.startTime)}
                          </p>
                          <p className="line-clamp-2 font-medium text-indigo-800 dark:text-indigo-200">
                            {b.skillTitle}
                          </p>
                          <p className="mt-0.5 text-[10px] text-indigo-600 dark:text-indigo-300">
                            {b.id} · {b.mentorName}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">{upcoming.map(renderBookingCard)}</div>
        )}
      </section>

      {/* Section 2: Completed Sessions */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Completed Sessions
          </h2>
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            {completed.length}
          </span>
        </div>
        {completed.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            No completed sessions yet. Once a mentor completes your session, you can leave a 1–5 star rating here.
          </div>
        ) : (
          <div className="space-y-3">{completed.map(renderBookingCard)}</div>
        )}
      </section>

      {/* Section 3: Cancelled Sessions */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Cancelled Sessions
          </h2>
          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {cancelled.length}
          </span>
        </div>
        {cancelled.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            No cancelled sessions.
          </div>
        ) : (
          <div className="space-y-3">{cancelled.map(renderBookingCard)}</div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel Booking ${cancelTarget?.id}?`}
        message={
          cancelTarget && refundPreview
            ? `Cancelling "${cancelTarget.skillTitle}" now will apply the ${
                refundPreview.isFullRefund ? '100% (≥ 2 hours before start)' : '50% rounded-down (< 2 hours before start)'
              } rule. You will receive ${refundPreview.refundAmount} credit${
                refundPreview.refundAmount === 1 ? '' : 's'
              } back and the time slot will reopen for other learners.`
            : ''
        }
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
        onConfirm={() => {
          if (cancelTarget) {
            cancelBooking(cancelTarget.id);
          }
          setCancelTarget(null);
        }}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
