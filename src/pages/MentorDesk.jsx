import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coins,
  GraduationCap,
  Plus,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import {
  ALLOWED_DURATIONS,
  BOOKING_STATUS,
  CATEGORIES,
  DIFFICULTY_LEVELS,
  MAX_CREDIT_COST,
  MIN_CREDIT_COST,
} from '../config/constants';
import { useSkillSwap } from '../context/SkillSwapContext';
import { CATEGORY_STYLES, formatDateOnly, formatDateTime, formatTimeOnly } from '../utils/formatters';
import { formatDurationUntil, getOfferStats } from '../utils/skillSwapEngine';

function toLocalInputValue(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function MentorDesk() {
  const { state, now, activeMember, createOffer, completeBooking } = useSkillSwap();

  // Create Skill Offer Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [level, setLevel] = useState(DIFFICULTY_LEVELS[0]);
  const [duration, setDuration] = useState(60);
  const [creditCost, setCreditCost] = useState(3);
  const [slotInput, setSlotInput] = useState(() => toLocalInputValue(Date.now() + 3600 * 1000 * 3));
  const [slots, setSlots] = useState([]);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [completionFeedback, setCompletionFeedback] = useState(null);

  const mentorOffers = useMemo(
    () => state.offers.filter((o) => o.mentorId === activeMember.id),
    [state.offers, activeMember.id]
  );

  // Mentor's bookings sorted by session startTime ascending
  const mentorBookings = useMemo(
    () =>
      state.bookings
        .filter((b) => b.mentorId === activeMember.id)
        .sort((a, b) => a.startTime - b.startTime),
    [state.bookings, activeMember.id]
  );

  const completedMentorSessions = mentorBookings.filter(
    (b) => b.status === BOOKING_STATUS.COMPLETED
  ).length;
  const totalMentorEarnings = mentorBookings
    .filter((b) => b.status === BOOKING_STATUS.COMPLETED)
    .reduce((sum, b) => sum + b.creditCost, 0);

  const handleAddSlot = () => {
    setFormError('');
    if (!slotInput) {
      setFormError('Please choose a valid date and time before adding a slot.');
      return;
    }
    const ts = new Date(slotInput).getTime();
    if (!Number.isFinite(ts)) {
      setFormError('Invalid date/time format.');
      return;
    }
    if (ts <= Date.now()) {
      setFormError('Slot time must be in the future.');
      return;
    }
    if (slots.includes(ts)) {
      setFormError('This exact time slot is already added.');
      return;
    }
    setSlots((prev) => [...prev, ts].sort((a, b) => a - b));
  };

  const handleQuickAddOffset = (hoursAhead) => {
    setFormError('');
    const ts = Date.now() + Math.round(hoursAhead * 3600 * 1000);
    setSlots((prev) => (prev.includes(ts) ? prev : [...prev, ts].sort((a, b) => a - b)));
  };

  const handleRemoveSlot = (ts) => {
    setSlots((prev) => prev.filter((item) => item !== ts));
  };

  const handleCreateOffer = (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const res = createOffer({
      title,
      category,
      description,
      level,
      duration,
      creditCost,
      slotTimestamps: slots,
    });

    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    setTitle('');
    setDescription('');
    setSlots([]);
    setFormSuccess(`Skill offer "${res.offer.title}" (${res.offer.id}) published to the Marketplace!`);
  };

  const handleCompleteBooking = (bookingId) => {
    const res = completeBooking(bookingId);
    if (res.ok) {
      setCompletionFeedback({
        ok: true,
        message: `Completed ${bookingId}. +${res.transaction.amount} credits added to ${activeMember.name}'s wallet.`,
      });
    } else {
      setCompletionFeedback({
        ok: false,
        message: res.error,
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* Header + Mentor Stats */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4E6] px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
            <GraduationCap className="h-3.5 w-3.5 text-amber-500" /> Mentor Desk
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-[#27235C] sm:text-3xl dark:text-white">
            Teach &amp; Earn <span className="text-amber-500">Time Credits</span> ({activeMember.name})
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Create skill offers, manage learner bookings, and mark completed sessions to earn credits.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="text-slate-500">Published Offers</span>
            <p className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              {mentorOffers.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="text-slate-500">Completed</span>
            <p className="font-display text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
              {completedMentorSessions}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs dark:border-slate-800 dark:bg-slate-900">
            <span className="text-slate-500">Mentor Earnings</span>
            <p className="font-display text-lg font-extrabold text-indigo-600 dark:text-indigo-400">
              +{totalMentorEarnings} Cr
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Create Offer Form + Manage Bookings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* A. Create Skill Offer Form (5 cols) */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Create Skill Offer
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            All fields and at least one future time slot are required.
          </p>

          <form onSubmit={handleCreateOffer} noValidate className="mt-5 space-y-4">
            {formError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{formError}</span>
              </div>
            )}

            {formSuccess && (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{formSuccess}</span>
              </div>
            )}

            <div>
              <label htmlFor="offer-title" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Skill Title
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Git & GitHub Collaboration Workshop"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="offer-category" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="offer-level" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Difficulty Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {DIFFICULTY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="offer-desc" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Description
              </label>
              <textarea
                id="offer-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what learners will build or practice in this session..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="offer-duration" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Duration
                </label>
                <select
                  id="offer-duration"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {ALLOWED_DURATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d} minutes
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="offer-cost" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Credit Cost ({MIN_CREDIT_COST}–{MAX_CREDIT_COST})
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  min={MIN_CREDIT_COST}
                  max={MAX_CREDIT_COST}
                  value={creditCost}
                  onChange={(e) => setCreditCost(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            {/* Available Time Slots Builder */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <label htmlFor="slot-datetime" className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <CalendarPlus className="h-3.5 w-3.5 text-indigo-500" />
                Available Time Slots ({slots.length} added)
              </label>

              <div className="mt-2 flex gap-2">
                <input
                  id="slot-datetime"
                  type="datetime-local"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleAddSlot}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-indigo-600 dark:bg-indigo-600"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleQuickAddOffset(3)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  +3 hrs
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAddOffset(24)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  +1 day
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAddOffset(48)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  +2 days
                </button>
              </div>

              {slots.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  {slots.map((ts) => (
                    <div
                      key={ts}
                      className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 text-xs shadow-2xs dark:bg-slate-900"
                    >
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {formatDateTime(ts)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(ts)}
                        aria-label="Remove slot"
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 py-2.5 text-sm font-bold text-white shadow-md shadow-amber-500/20 transition hover:brightness-105"
            >
              Publish Skill Offer
            </button>
          </form>
        </section>

        {/* B & C. Manage Bookings & Complete Sessions (7 cols) */}
        <section className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Bookings on Your Offers ({mentorBookings.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sorted by session start time. Mark a Booked session Completed after its start time to receive credits.
                </p>
              </div>
            </div>

            {completionFeedback && (
              <div
                className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                  completionFeedback.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100'
                    : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100'
                }`}
              >
                {completionFeedback.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                )}
                <span>{completionFeedback.message}</span>
              </div>
            )}

            {mentorBookings.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700">
                No learners have booked {activeMember.name}&apos;s offers yet. Switch to another member and book one of {activeMember.name}&apos;s offers to test!
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {mentorBookings.map((booking) => {
                  const hasStarted = now > booking.startTime;
                  const isBooked = booking.status === BOOKING_STATUS.BOOKED;
                  const isCompleted = booking.status === BOOKING_STATUS.COMPLETED;
                  const isCancelled = booking.status === BOOKING_STATUS.CANCELLED;

                  return (
                    <div
                      key={booking.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/30"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-700 shadow-2xs dark:bg-slate-900 dark:text-slate-200">
                            {booking.id}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              isBooked
                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                                : isCompleted
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                  : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {booking.status}
                          </span>
                          {isBooked && (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                hasStarted
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              }`}
                            >
                              {hasStarted
                                ? 'Start time passed · Ready'
                                : `Starts in ${formatDurationUntil(booking.startTime - now)}`}
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {booking.skillTitle}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" /> Learner:{' '}
                            <strong className="text-slate-800 dark:text-slate-200">
                              {booking.learnerName}
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {formatDateOnly(booking.startTime)} · {formatTimeOnly(booking.startTime)} ({booking.duration}m)
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400">
                            <Coins className="h-3.5 w-3.5" /> {booking.creditCost} Cr
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isBooked ? (
                          <button
                            type="button"
                            onClick={() => handleCompleteBooking(booking.id)}
                            className={`rounded-xl px-4 py-2 text-xs font-bold shadow-2xs transition ${
                              hasStarted
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                            }`}
                          >
                            Mark Completed
                          </button>
                        ) : isCompleted ? (
                          <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" /> +{booking.creditCost} Cr Earned
                          </span>
                        ) : isCancelled ? (
                          <span className="inline-block rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            Cancelled (Locked)
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mentor's Published Offers List */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Your Published Offers ({mentorOffers.length})
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {mentorOffers.map((offer) => {
                const stats = getOfferStats(offer, now);
                const catStyle = CATEGORY_STYLES[offer.category] || CATEGORY_STYLES.Programming;
                return (
                  <div
                    key={offer.id}
                    className="rounded-xl border border-slate-200/80 p-4 text-xs dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${catStyle.badge}`}>
                        {offer.category}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-amber-500">
                        <Star className="h-3.5 w-3.5 fill-amber-400" />
                        {stats.averageRating || 'New'}
                      </span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
                      {offer.title}
                    </h3>
                    <p className="mt-1 text-slate-500 dark:text-slate-400">
                      {offer.level} · {offer.duration}m · {offer.creditCost} Cr ·{' '}
                      <strong className={stats.isFullyBooked ? 'text-rose-600' : 'text-emerald-600'}>
                        {stats.openSlotsCount} open slots
                      </strong>
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
