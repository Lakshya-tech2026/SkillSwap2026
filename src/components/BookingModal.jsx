import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Lock,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { CATEGORY_STYLES, LEVEL_STYLES, formatDateOnly, formatTimeOnly } from '../utils/formatters';
import { getOfferStats } from '../utils/skillSwapEngine';

export default function BookingModal({ offerId, onClose }) {
  const { state, now, activeMember, walletSummary, bookSession } = useSkillSwap();
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [bookingResult, setBookingResult] = useState(null);

  const offer = state.offers.find((o) => o.id === offerId);

  useEffect(() => {
    if (!offer) return;
    const stats = getOfferStats(offer, now);
    setSelectedSlotId(stats.futureOpenSlots[0]?.id || offer.slots[0]?.id || null);
    setBookingResult(null);
  }, [offerId]);

  if (!offer) return null;

  const mentor = state.members.find((m) => m.id === offer.mentorId);
  const stats = getOfferStats(offer, now);
  const isOwnOffer = offer.mentorId === activeMember.id;
  const catStyle = CATEGORY_STYLES[offer.category] || CATEGORY_STYLES.Programming;
  const levelStyle = LEVEL_STYLES[offer.level] || LEVEL_STYLES.Beginner;

  const sortedSlots = [...(offer.slots || [])].sort((a, b) => a.startTime - b.startTime);

  const handleConfirmBook = () => {
    if (!selectedSlotId) {
      setBookingResult({
        ok: false,
        error: 'Please select a time slot before clicking Book Session.',
      });
      return;
    }
    const res = bookSession(offer.id, selectedSlotId);
    setBookingResult(res);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Top gradient bar */}
        <div className={`h-2 w-full bg-gradient-to-r ${catStyle.accent}`} />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${catStyle.badge}`}>
                {offer.category}
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${levelStyle}`}>
                {offer.level}
              </span>
              {stats.isFullyBooked && (
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                  Fully Booked
                </span>
              )}
              {isOwnOffer && (
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  Your Offer
                </span>
              )}
            </div>
            <h2
              id="booking-modal-title"
              className="mt-2 text-xl font-bold text-slate-900 dark:text-white"
            >
              {offer.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Confirmation State */}
          {bookingResult?.ok ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-800/80 dark:bg-emerald-950/40">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div className="flex-1">
                  <h3 className="text-base font-bold text-emerald-950 dark:text-emerald-100">
                    Session Booked Successfully!
                  </h3>
                  <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-200">
                    Your booking has been confirmed and {bookingResult.booking.creditCost} credit
                    {bookingResult.booking.creditCost === 1 ? '' : 's'} deducted from your wallet.
                  </p>

                  <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-white/80 p-4 text-xs sm:grid-cols-2 dark:bg-slate-900/70">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Booking ID</span>
                      <p className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                        {bookingResult.booking.id}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Updated Balance</span>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {walletSummary.balance} Credits
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Session Time</span>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        {formatDateOnly(bookingResult.booking.startTime)} ·{' '}
                        {formatTimeOnly(bookingResult.booking.startTime)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400">Mentor</span>
                      <p className="font-semibold text-slate-800 dark:text-slate-200">
                        {bookingResult.booking.mentorName}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* Blocked / Error Banner */}
          {bookingResult && !bookingResult.ok && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-100">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              <div className="text-sm">
                <p className="font-semibold">Booking Blocked</p>
                <p className="mt-0.5 opacity-90">{bookingResult.error}</p>
              </div>
            </div>
          )}

          {/* Description & Key Metrics */}
          <div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {offer.description}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5" /> Duration
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {offer.duration} mins
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Coins className="h-3.5 w-3.5" /> Credit Cost
                </div>
                <p className="mt-1 text-sm font-bold text-indigo-600 dark:text-indigo-400">
                  {offer.creditCost} {offer.creditCost === 1 ? 'Credit' : 'Credits'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Star className="h-3.5 w-3.5" /> Rating
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {stats.ratingCount > 0 ? `${stats.averageRating} (${stats.ratingCount})` : 'New'}
                </p>
              </div>
            </div>
          </div>

          {/* Mentor Profile Card */}
          {mentor && (
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${mentor.avatarBg} text-sm font-bold text-white shadow-sm`}
                >
                  {mentor.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {mentor.fullName}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      <UserCheck className="h-3 w-3" /> Peer Mentor
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{mentor.role}</p>
                </div>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {mentor.bio}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {mentor.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 shadow-2xs dark:bg-slate-900 dark:text-slate-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Time Slot Selector */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Calendar className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Select a Time Slot ({stats.openSlotsCount} open)
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Your balance: <strong className="text-slate-800 dark:text-slate-200">{walletSummary.balance} cr</strong>
              </span>
            </div>

            {sortedSlots.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700">
                No time slots configured for this offer.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {sortedSlots.map((slot) => {
                  const isPast = slot.startTime <= now;
                  const isOccupied = slot.isBooked;
                  const isSelected = selectedSlotId === slot.id;

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setBookingResult(null);
                      }}
                      className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-950/50'
                          : isOccupied || isPast
                            ? 'border-slate-200 bg-slate-100/80 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400'
                            : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-700'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {formatDateOnly(slot.startTime)}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {formatTimeOnly(slot.startTime)} · {offer.duration}m
                        </p>
                      </div>
                      {isOccupied ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                          <Lock className="h-3 w-3" /> Occupied
                        </span>
                      ) : isPast ? (
                        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          Past
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          Open
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Peer Reviews */}
          {(offer.ratings || []).length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">
                Learner Reviews ({offer.ratings.length})
              </h3>
              <div className="space-y-2">
                {offer.ratings
                  .slice()
                  .reverse()
                  .slice(0, 3)
                  .map((r) => {
                    const reviewer = state.members.find((m) => m.id === r.learnerId);
                    return (
                      <div
                        key={r.id}
                        className="rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {reviewer ? reviewer.name : 'Student'}
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-500">
                            <Star className="h-3.5 w-3.5 fill-amber-400" /> {r.rating}/5
                          </span>
                        </div>
                        {r.comment && (
                          <p className="mt-1 text-slate-600 dark:text-slate-300">{r.comment}</p>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/80 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {isOwnOffer
              ? 'You created this offer. Self-booking is blocked.'
              : 'Credits are deducted immediately upon booking.'}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleConfirmBook}
              disabled={stats.isFullyBooked && sortedSlots.length === 0}
              className="rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-2 text-sm font-bold text-white shadow-md shadow-amber-500/25 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Book Session ({offer.creditCost} Cr)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
