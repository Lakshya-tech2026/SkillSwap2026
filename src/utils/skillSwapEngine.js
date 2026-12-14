import {
  ALLOWED_DURATIONS,
  BOOKING_STATUS,
  CATEGORIES,
  DIFFICULTY_LEVELS,
  MAX_ACTIVE_BOOKINGS,
  MAX_CREDIT_COST,
  MIN_CREDIT_COST,
  STARTING_CREDITS,
  TRANSACTION_TYPES,
  TWO_HOURS_MS,
} from '../config/constants';

function nextId(prefix, currentCounter, existingSet) {
  let seq = currentCounter;
  let candidate = `${prefix}-${seq}`;
  while (existingSet.has(candidate)) {
    seq += 1;
    candidate = `${prefix}-${seq}`;
  }
  return { id: candidate, nextCounter: seq + 1 };
}

/**
 * Computes a member's wallet balance strictly from startingCredits + sum(ledger transactions).
 */
export function getMemberWalletBalance(state, memberId) {
  const member = state.members.find((m) => m.id === memberId);
  const base = member ? member.startingCredits : STARTING_CREDITS;
  const ledgerSum = state.transactions
    .filter((t) => t.memberId === memberId)
    .reduce((sum, t) => sum + t.amount, 0);
  return base + ledgerSum;
}

/**
 * Returns full wallet summary including earned, spent, refunded, and reconciliation check.
 */
export function getMemberWalletSummary(state, memberId) {
  const member = state.members.find((m) => m.id === memberId);
  const startingCredits = member ? member.startingCredits : STARTING_CREDITS;
  const memberTxns = state.transactions
    .filter((t) => t.memberId === memberId)
    .sort((a, b) => b.createdAt - a.createdAt || b.seq - a.seq);

  let totalEarned = 0;
  let totalSpent = 0;
  let totalRefunded = 0;
  let ledgerSum = 0;

  for (const txn of memberTxns) {
    ledgerSum += txn.amount;
    if (txn.type === TRANSACTION_TYPES.EARNING) {
      totalEarned += txn.amount;
    } else if (txn.type === TRANSACTION_TYPES.BOOKING) {
      totalSpent += Math.abs(txn.amount);
    } else if (txn.type === TRANSACTION_TYPES.REFUND) {
      totalRefunded += txn.amount;
    }
  }

  const balance = startingCredits + ledgerSum;
  return {
    startingCredits,
    balance,
    ledgerSum,
    totalEarned,
    totalSpent,
    totalRefunded,
    transactions: memberTxns,
    isReconciled: balance === startingCredits + ledgerSum,
  };
}

/**
 * Computes live offer stats: averageRating, ratingCount, openSlotsCount, isFullyBooked.
 */
export function getOfferStats(offer, now = Date.now()) {
  const ratings = offer.ratings || [];
  const ratingCount = ratings.length;
  const averageRating =
    ratingCount > 0
      ? Number((ratings.reduce((sum, r) => sum + r.rating, 0) / ratingCount).toFixed(1))
      : 0;

  const futureOpenSlots = (offer.slots || [])
    .filter((slot) => !slot.isBooked && slot.startTime > now)
    .sort((a, b) => a.startTime - b.startTime);

  const openSlotsCount = futureOpenSlots.length;
  const isFullyBooked = openSlotsCount === 0;

  return {
    averageRating,
    ratingCount,
    openSlotsCount,
    futureOpenSlots,
    isFullyBooked,
  };
}

/**
 * Formats relative time delta cleanly for error/status messages.
 */
export function formatDurationUntil(ms) {
  const abs = Math.abs(ms);
  const mins = Math.ceil(abs / 60000);
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'}`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (remMins === 0) return `${hrs} hr${hrs === 1 ? '' : 's'}`;
  return `${hrs}h ${remMins}m`;
}

/**
 * Centralized booking engine enforcing all 5+ validation rules and atomic wallet deduction.
 */
export function bookSession(state, { learnerId, offerId, slotId }, now = Date.now()) {
  const learner = state.members.find((m) => m.id === learnerId);
  if (!learner) {
    return { ok: false, errorCode: 'INVALID_MEMBER', error: 'Selected member could not be found.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, errorCode: 'INVALID_OFFER', error: 'Selected skill offer could not be found.' };
  }

  const mentor = state.members.find((m) => m.id === offer.mentorId);

  // Rule E: Prevent self-booking
  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      errorCode: 'SELF_BOOKING',
      error: 'Self-booking is not allowed. You cannot book your own skill offer.',
    };
  }

  // Validate slot existence
  const slot = (offer.slots || []).find((s) => s.id === slotId);
  if (!slot) {
    return {
      ok: false,
      errorCode: 'INVALID_SLOT',
      error: 'The selected time slot is invalid or no longer exists.',
    };
  }

  // Rule B: Occupied slot
  if (slot.isBooked) {
    return {
      ok: false,
      errorCode: 'OCCUPIED_SLOT',
      error: 'Slot unavailable: another learner has already booked this time slot.',
    };
  }

  // Past slot block
  if (slot.startTime <= now) {
    return {
      ok: false,
      errorCode: 'PAST_SLOT',
      error: 'This time slot is in the past and can no longer be booked.',
    };
  }

  // Rule C: Maximum 3 active Booked sessions per learner
  const activeLearnerBookings = state.bookings.filter(
    (b) => b.learnerId === learnerId && b.status === BOOKING_STATUS.BOOKED
  );
  if (activeLearnerBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      errorCode: 'MAX_BOOKINGS_REACHED',
      error: `Booking limit reached: you already have ${MAX_ACTIVE_BOOKINGS} active Booked sessions. Complete or cancel one before booking another.`,
    };
  }

  // Rule D: Overlapping session check against existing active Booked sessions
  const newStart = slot.startTime;
  const newEnd = slot.startTime + offer.duration * 60000;
  const overlapping = activeLearnerBookings.find((b) => {
    const bStart = b.startTime;
    const bEnd = b.startTime + b.duration * 60000;
    return bStart < newEnd && newStart < bEnd;
  });

  if (overlapping) {
    const overlapTime = new Date(overlapping.startTime).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    return {
      ok: false,
      errorCode: 'OVERLAPPING_SESSION',
      error: `Time conflict: this slot overlaps with your active session "${overlapping.skillTitle}" (${overlapping.id}) at ${overlapTime}.`,
    };
  }

  // Rule A: Insufficient credits
  const currentBalance = getMemberWalletBalance(state, learnerId);
  if (currentBalance < offer.creditCost) {
    return {
      ok: false,
      errorCode: 'INSUFFICIENT_CREDITS',
      error: `Not enough credits: "${offer.title}" costs ${offer.creditCost} credits, but your current balance is ${currentBalance} credits.`,
    };
  }

  // Generate unique IDs
  const existingBookingIds = new Set(state.bookings.map((b) => b.id));
  const { id: bookingId, nextCounter: nextBookingCounter } = nextId(
    'BK',
    state.counters.booking,
    existingBookingIds
  );

  const existingTxnIds = new Set(state.transactions.map((t) => t.id));
  const { id: txnId, nextCounter: nextTxnCounter } = nextId(
    'TXN',
    state.counters.transaction,
    existingTxnIds
  );

  const existingNotifIds = new Set(state.notifications.map((n) => n.id));
  const notif1 = nextId('NTF', state.counters.notification, existingNotifIds);
  existingNotifIds.add(notif1.id);
  const notif2 = nextId('NTF', notif1.nextCounter, existingNotifIds);

  const newBalance = currentBalance - offer.creditCost;

  const newBooking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    skillTitle: offer.title,
    category: offer.category,
    mentorId: offer.mentorId,
    mentorName: mentor ? mentor.name : 'Mentor',
    learnerId: learner.id,
    learnerName: learner.name,
    startTime: slot.startTime,
    duration: offer.duration,
    creditCost: offer.creditCost,
    status: BOOKING_STATUS.BOOKED,
    createdAt: now,
    cancelledAt: null,
    completedAt: null,
    refundAmount: 0,
    rated: false,
    ratingValue: null,
    ratingComment: '',
  };

  const newTransaction = {
    id: txnId,
    seq: nextTxnCounter - 1,
    memberId: learnerId,
    type: TRANSACTION_TYPES.BOOKING,
    amount: -offer.creditCost,
    balanceAfter: newBalance,
    bookingId,
    offerId: offer.id,
    sessionTitle: offer.title,
    note: `Booked session with ${mentor ? mentor.name : 'Mentor'}`,
    createdAt: now,
  };

  const updatedOffers = state.offers.map((o) => {
    if (o.id !== offer.id) return o;
    return {
      ...o,
      slots: o.slots.map((s) =>
        s.id === slot.id ? { ...s, isBooked: true, bookingId } : s
      ),
    };
  });

  const newNotifications = [
    {
      id: notif1.id,
      memberId: learnerId,
      title: 'Session Booked',
      message: `Confirmed ${bookingId} for "${offer.title}" (${offer.creditCost} credits deducted).`,
      type: 'success',
      read: false,
      createdAt: now,
    },
    {
      id: notif2.id,
      memberId: offer.mentorId,
      title: 'New Learner Booking',
      message: `${learner.name} booked "${offer.title}" (${bookingId}). Credits will be added after completion.`,
      type: 'info',
      read: false,
      createdAt: now,
    },
    ...state.notifications,
  ];

  const nextState = {
    ...state,
    offers: updatedOffers,
    bookings: [newBooking, ...state.bookings],
    transactions: [newTransaction, ...state.transactions],
    notifications: newNotifications,
    counters: {
      ...state.counters,
      booking: nextBookingCounter,
      transaction: nextTxnCounter,
      notification: notif2.nextCounter,
    },
  };

  return { ok: true, state: nextState, booking: newBooking, transaction: newTransaction };
}

/**
 * Calculates refund preview according to the 2-hour rule.
 */
export function calculateCancellationRefund(booking, now = Date.now()) {
  const timeUntilStart = booking.startTime - now;
  const isFullRefund = timeUntilStart >= TWO_HOURS_MS;
  const refundAmount = isFullRefund
    ? booking.creditCost
    : Math.floor(booking.creditCost * 0.5);

  return {
    isFullRefund,
    refundAmount,
    timeUntilStart,
    percentage: isFullRefund ? 100 : 50,
  };
}

/**
 * Cancels a Booked session, enforces 2-hour refund rule, frees slot, and logs Refund transaction.
 */
export function cancelBooking(state, { actorId, bookingId }, now = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, errorCode: 'NOT_FOUND', error: 'Booking could not be found.' };
  }

  if (booking.learnerId !== actorId) {
    return { ok: false, errorCode: 'UNAUTHORIZED', error: 'Only the learner who booked this session can cancel it.' };
  }

  if (booking.status === BOOKING_STATUS.COMPLETED) {
    return { ok: false, errorCode: 'ALREADY_COMPLETED', error: 'Completed sessions cannot be cancelled.' };
  }

  if (booking.status === BOOKING_STATUS.CANCELLED) {
    return { ok: false, errorCode: 'ALREADY_CANCELLED', error: 'This session has already been cancelled.' };
  }

  const { isFullRefund, refundAmount } = calculateCancellationRefund(booking, now);
  const currentBalance = getMemberWalletBalance(state, actorId);
  const newBalance = currentBalance + refundAmount;

  const existingTxnIds = new Set(state.transactions.map((t) => t.id));
  const { id: txnId, nextCounter: nextTxnCounter } = nextId(
    'TXN',
    state.counters.transaction,
    existingTxnIds
  );

  const existingNotifIds = new Set(state.notifications.map((n) => n.id));
  const notif1 = nextId('NTF', state.counters.notification, existingNotifIds);
  existingNotifIds.add(notif1.id);
  const notif2 = nextId('NTF', notif1.nextCounter, existingNotifIds);

  const newTransaction = {
    id: txnId,
    seq: nextTxnCounter - 1,
    memberId: actorId,
    type: TRANSACTION_TYPES.REFUND,
    amount: refundAmount,
    balanceAfter: newBalance,
    bookingId: booking.id,
    offerId: booking.offerId,
    sessionTitle: booking.skillTitle,
    note: isFullRefund
      ? `100% refund (cancelled ≥ 2 hours before start)`
      : `50% rounded-down refund (cancelled < 2 hours before start)`,
    createdAt: now,
  };

  const updatedBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: BOOKING_STATUS.CANCELLED,
          cancelledAt: now,
          refundAmount,
        }
      : b
  );

  // Release the slot so another learner can book it
  const updatedOffers = state.offers.map((o) => {
    if (o.id !== booking.offerId) return o;
    return {
      ...o,
      slots: o.slots.map((s) =>
        s.id === booking.slotId && s.bookingId === booking.id
          ? { ...s, isBooked: false, bookingId: null }
          : s
      ),
    };
  });

  const newNotifications = [
    {
      id: notif1.id,
      memberId: actorId,
      title: 'Booking Cancelled',
      message: `Cancelled ${booking.id} ("${booking.skillTitle}"). Refunded ${refundAmount} credit${refundAmount === 1 ? '' : 's'}.`,
      type: 'warning',
      read: false,
      createdAt: now,
    },
    {
      id: notif2.id,
      memberId: booking.mentorId,
      title: 'Session Slot Released',
      message: `${booking.learnerName} cancelled ${booking.id} ("${booking.skillTitle}"). The time slot is open again.`,
      type: 'info',
      read: false,
      createdAt: now,
    },
    ...state.notifications,
  ];

  const nextState = {
    ...state,
    offers: updatedOffers,
    bookings: updatedBookings,
    transactions: [newTransaction, ...state.transactions],
    notifications: newNotifications,
    counters: {
      ...state.counters,
      transaction: nextTxnCounter,
      notification: notif2.nextCounter,
    },
  };

  return {
    ok: true,
    state: nextState,
    refundAmount,
    isFullRefund,
    transaction: newTransaction,
  };
}

/**
 * Mentor marks a Booked session as Completed strictly after its start time.
 * Transfers credits to mentor's wallet with an Earning ledger entry.
 */
export function completeBooking(state, { actorId, bookingId }, now = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, errorCode: 'NOT_FOUND', error: 'Booking could not be found.' };
  }

  if (booking.mentorId !== actorId) {
    return { ok: false, errorCode: 'UNAUTHORIZED', error: 'Only the mentor of this offer can mark it completed.' };
  }

  if (booking.status === BOOKING_STATUS.CANCELLED) {
    return {
      ok: false,
      errorCode: 'CANCELLED_SESSION',
      error: 'Cancelled sessions cannot be marked as completed.',
    };
  }

  if (booking.status === BOOKING_STATUS.COMPLETED) {
    return {
      ok: false,
      errorCode: 'ALREADY_COMPLETED',
      error: 'This session has already been completed.',
    };
  }

  // Must be strictly after session start time using real current time
  if (now <= booking.startTime) {
    return {
      ok: false,
      errorCode: 'BEFORE_START_TIME',
      error: `Cannot complete early: this session starts in ${formatDurationUntil(booking.startTime - now)}. You can mark it Completed only after its start time.`,
    };
  }

  const currentMentorBalance = getMemberWalletBalance(state, actorId);
  const newBalance = currentMentorBalance + booking.creditCost;

  const existingTxnIds = new Set(state.transactions.map((t) => t.id));
  const { id: txnId, nextCounter: nextTxnCounter } = nextId(
    'TXN',
    state.counters.transaction,
    existingTxnIds
  );

  const existingNotifIds = new Set(state.notifications.map((n) => n.id));
  const notif1 = nextId('NTF', state.counters.notification, existingNotifIds);
  existingNotifIds.add(notif1.id);
  const notif2 = nextId('NTF', notif1.nextCounter, existingNotifIds);

  const newTransaction = {
    id: txnId,
    seq: nextTxnCounter - 1,
    memberId: actorId,
    type: TRANSACTION_TYPES.EARNING,
    amount: booking.creditCost,
    balanceAfter: newBalance,
    bookingId: booking.id,
    offerId: booking.offerId,
    sessionTitle: booking.skillTitle,
    note: `Earned from mentoring ${booking.learnerName}`,
    createdAt: now,
  };

  const updatedBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          status: BOOKING_STATUS.COMPLETED,
          completedAt: now,
        }
      : b
  );

  const newNotifications = [
    {
      id: notif1.id,
      memberId: actorId,
      title: 'Credits Earned!',
      message: `Completed ${booking.id} ("${booking.skillTitle}"). +${booking.creditCost} credits added to your wallet.`,
      type: 'success',
      read: false,
      createdAt: now,
    },
    ...(state.members.some((m) => m.id === booking.learnerId)
      ? [
          {
            id: notif2.id,
            memberId: booking.learnerId,
            title: 'Session Completed — Leave a Rating',
            message: `${booking.mentorName} marked "${booking.skillTitle}" (${booking.id}) as Completed. Rate your mentor in My Sessions!`,
            type: 'info',
            read: false,
            createdAt: now,
          },
        ]
      : []),
    ...state.notifications,
  ];

  const nextState = {
    ...state,
    bookings: updatedBookings,
    transactions: [newTransaction, ...state.transactions],
    notifications: newNotifications,
    counters: {
      ...state.counters,
      transaction: nextTxnCounter,
      notification: notif2.nextCounter,
    },
  };

  return {
    ok: true,
    state: nextState,
    transaction: newTransaction,
  };
}

/**
 * Allows a learner to rate a Completed booking once (1-5 stars) and updates offer ratings.
 */
export function rateBooking(state, { actorId, bookingId, rating, comment = '' }, now = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, errorCode: 'NOT_FOUND', error: 'Booking could not be found.' };
  }

  if (booking.learnerId !== actorId) {
    return { ok: false, errorCode: 'UNAUTHORIZED', error: 'Only the learner can rate this session.' };
  }

  if (booking.status !== BOOKING_STATUS.COMPLETED) {
    return { ok: false, errorCode: 'NOT_COMPLETED', error: 'You can only rate sessions that are Completed.' };
  }

  const offer = state.offers.find((o) => o.id === booking.offerId);
  if (!offer) {
    return { ok: false, errorCode: 'OFFER_NOT_FOUND', error: 'Associated skill offer not found.' };
  }

  if (booking.rated || (offer.ratings || []).some((r) => r.bookingId === bookingId)) {
    return {
      ok: false,
      errorCode: 'DUPLICATE_RATING',
      error: 'Duplicate rating blocked: you have already rated this completed session.',
    };
  }

  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return {
      ok: false,
      errorCode: 'INVALID_RATING',
      error: 'Rating must be a whole number between 1 and 5 stars.',
    };
  }

  const existingRatingIds = new Set(
    state.offers.flatMap((o) => (o.ratings || []).map((r) => r.id))
  );
  const { id: ratingId, nextCounter: nextRatingCounter } = nextId(
    'RAT',
    state.counters.rating,
    existingRatingIds
  );

  const existingNotifIds = new Set(state.notifications.map((n) => n.id));
  const notif = nextId('NTF', state.counters.notification, existingNotifIds);

  const trimmedComment = comment.trim();

  const updatedBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          rated: true,
          ratingValue: numericRating,
          ratingComment: trimmedComment,
        }
      : b
  );

  const updatedOffers = state.offers.map((o) => {
    if (o.id !== offer.id) return o;
    return {
      ...o,
      ratings: [
        ...(o.ratings || []),
        {
          id: ratingId,
          bookingId,
          learnerId: actorId,
          rating: numericRating,
          comment: trimmedComment,
          createdAt: now,
        },
      ],
    };
  });

  const nextState = {
    ...state,
    offers: updatedOffers,
    bookings: updatedBookings,
    notifications: [
      {
        id: notif.id,
        memberId: booking.mentorId,
        title: 'New Session Rating',
        message: `${booking.learnerName} rated "${booking.skillTitle}" ${numericRating}/5 stars.`,
        type: 'success',
        read: false,
        createdAt: now,
      },
      ...state.notifications,
    ],
    counters: {
      ...state.counters,
      rating: nextRatingCounter,
      notification: notif.nextCounter,
    },
  };

  return { ok: true, state: nextState };
}

/**
 * Validates and creates a new Skill Offer for a mentor with at least one valid future slot.
 */
export function createOffer(
  state,
  { mentorId, title, category, description, level, duration, creditCost, slotTimestamps },
  now = Date.now()
) {
  const mentor = state.members.find((m) => m.id === mentorId);
  if (!mentor) {
    return { ok: false, errorCode: 'INVALID_MEMBER', error: 'Invalid mentor account.' };
  }

  const cleanTitle = (title || '').trim();
  const cleanDesc = (description || '').trim();
  const numDuration = Number(duration);
  const numCost = Number(creditCost);

  if (!cleanTitle) {
    return { ok: false, errorCode: 'EMPTY_TITLE', error: 'Skill title is required.' };
  }
  if (!CATEGORIES.includes(category)) {
    return { ok: false, errorCode: 'INVALID_CATEGORY', error: 'Please select a valid skill category.' };
  }
  if (!cleanDesc) {
    return { ok: false, errorCode: 'EMPTY_DESCRIPTION', error: 'Please provide a brief description of what learners will cover.' };
  }
  if (!DIFFICULTY_LEVELS.includes(level)) {
    return { ok: false, errorCode: 'INVALID_LEVEL', error: 'Please select a valid difficulty level.' };
  }
  if (!ALLOWED_DURATIONS.includes(numDuration)) {
    return { ok: false, errorCode: 'INVALID_DURATION', error: 'Session duration must be 30 or 60 minutes.' };
  }
  if (!Number.isInteger(numCost) || numCost < MIN_CREDIT_COST || numCost > MAX_CREDIT_COST) {
    return {
      ok: false,
      errorCode: 'INVALID_COST',
      error: `Credit cost must be a whole number between ${MIN_CREDIT_COST} and ${MAX_CREDIT_COST}.`,
    };
  }

  if (!Array.isArray(slotTimestamps) || slotTimestamps.length === 0) {
    return {
      ok: false,
      errorCode: 'NO_SLOTS',
      error: 'At least one available future time slot is required.',
    };
  }

  const uniqueTimes = Array.from(
    new Set(slotTimestamps.map((ts) => Number(ts)).filter((ts) => Number.isFinite(ts)))
  ).sort((a, b) => a - b);

  if (uniqueTimes.length === 0) {
    return {
      ok: false,
      errorCode: 'INVALID_SLOTS',
      error: 'Please add at least one valid date and time slot.',
    };
  }

  const pastSlot = uniqueTimes.find((ts) => ts <= now);
  if (pastSlot !== undefined) {
    return {
      ok: false,
      errorCode: 'PAST_SLOT',
      error: 'All time slots must be scheduled in the future.',
    };
  }

  const existingOfferIds = new Set(state.offers.map((o) => o.id));
  const { id: offerId, nextCounter: nextOfferCounter } = nextId(
    'OFF',
    state.counters.offer,
    existingOfferIds
  );

  let slotCounter = state.counters.slot;
  const existingSlotIds = new Set(state.offers.flatMap((o) => (o.slots || []).map((s) => s.id)));
  const slots = uniqueTimes.map((ts) => {
    const res = nextId(`${offerId}-S`, slotCounter, existingSlotIds);
    slotCounter = res.nextCounter;
    existingSlotIds.add(res.id);
    return {
      id: res.id,
      startTime: ts,
      isBooked: false,
      bookingId: null,
    };
  });

  const existingNotifIds = new Set(state.notifications.map((n) => n.id));
  const notif = nextId('NTF', state.counters.notification, existingNotifIds);

  const newOffer = {
    id: offerId,
    title: cleanTitle,
    description: cleanDesc,
    mentorId,
    category,
    level,
    duration: numDuration,
    creditCost: numCost,
    createdAt: now,
    slots,
    ratings: [],
  };

  const nextState = {
    ...state,
    offers: [newOffer, ...state.offers],
    notifications: [
      {
        id: notif.id,
        memberId: mentorId,
        title: 'Skill Offer Published',
        message: `"${cleanTitle}" is now live in the Marketplace with ${slots.length} open slot${slots.length === 1 ? '' : 's'}.`,
        type: 'success',
        read: false,
        createdAt: now,
      },
      ...state.notifications,
    ],
    counters: {
      ...state.counters,
      offer: nextOfferCounter,
      slot: slotCounter,
      notification: notif.nextCounter,
    },
  };

  return { ok: true, state: nextState, offer: newOffer };
}

/**
 * Recommends up to 3 open offers based on previously booked categories (or top rated open offers).
 */
export function getRecommendedOffers(state, memberId, now = Date.now()) {
  const memberBookings = state.bookings.filter((b) => b.learnerId === memberId);
  const bookedCategories = new Set(memberBookings.map((b) => b.category));
  const bookedOfferIds = new Set(memberBookings.map((b) => b.offerId));

  const candidates = state.offers
    .filter((o) => o.mentorId !== memberId)
    .map((o) => ({ offer: o, stats: getOfferStats(o, now) }))
    .filter(({ stats }) => !stats.isFullyBooked);

  const scored = candidates.map(({ offer, stats }) => {
    let score = stats.averageRating;
    if (bookedCategories.has(offer.category)) score += 3;
    if (!bookedOfferIds.has(offer.id)) score += 1;
    return { offer, stats, score, reason: bookedCategories.has(offer.category) ? `Because you booked ${offer.category}` : 'Top rated peer skill' };
  });

  scored.sort((a, b) => b.score - a.score || b.stats.openSlotsCount - a.stats.openSlotsCount);
  return scored.slice(0, 3);
}

/**
 * Computes Mentor Leaderboard ranked by completed sessions, credits earned, and average rating.
 */
export function getTopMentors(state) {
  return state.members
    .map((member) => {
      const mentorOffers = state.offers.filter((o) => o.mentorId === member.id);
      const completedCount = state.bookings.filter(
        (b) => b.mentorId === member.id && b.status === BOOKING_STATUS.COMPLETED
      ).length;
      const creditsEarned = state.transactions
        .filter((t) => t.memberId === member.id && t.type === TRANSACTION_TYPES.EARNING)
        .reduce((sum, t) => sum + t.amount, 0);

      const allRatings = mentorOffers.flatMap((o) => o.ratings || []);
      const avgRating =
        allRatings.length > 0
          ? Number((allRatings.reduce((s, r) => s + r.rating, 0) / allRatings.length).toFixed(1))
          : 0;

      return {
        member,
        offersCount: mentorOffers.length,
        completedCount,
        creditsEarned,
        avgRating,
        reviewCount: allRatings.length,
      };
    })
    .sort(
      (a, b) =>
        b.completedCount - a.completedCount ||
        b.creditsEarned - a.creditsEarned ||
        b.avgRating - a.avgRating
    );
}
