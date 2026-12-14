import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BOOKING_STATUS, STORAGE_KEY, THEME_STORAGE_KEY } from '../config/constants';
import { createInitialState } from '../data/seedData';
import {
  bookSession as engineBookSession,
  cancelBooking as engineCancelBooking,
  completeBooking as engineCompleteBooking,
  createOffer as engineCreateOffer,
  getMemberWalletSummary,
  rateBooking as engineRateBooking,
} from '../utils/skillSwapEngine';

const SkillSwapContext = createContext(null);

function loadPersistedState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        Array.isArray(parsed.members) &&
        Array.isArray(parsed.offers) &&
        Array.isArray(parsed.bookings) &&
        Array.isArray(parsed.transactions) &&
        parsed.activeMemberId
      ) {
        const fresh = createInitialState(Date.now());
        const memberIds = new Set(fresh.members.map((member) => member.id));
        const seedOfferIds = new Set(fresh.offers.map((offer) => offer.id));
        const bookings = parsed.bookings.filter(
          (booking) =>
            memberIds.has(booking.learnerId) && memberIds.has(booking.mentorId)
        );
        const bookedSlotIds = new Set(
          bookings
            .filter((booking) => booking.status !== BOOKING_STATUS.CANCELLED)
            .map((booking) => booking.slotId)
        );
        const savedOffers = new Map(parsed.offers.map((offer) => [offer.id, offer]));
        const seedOffers = fresh.offers.map((offer) => {
          const savedOffer = savedOffers.get(offer.id);
          if (!savedOffer) return offer;
          const savedSlots = new Map((savedOffer.slots || []).map((slot) => [slot.id, slot]));
          return {
            ...offer,
            slots: offer.slots.map((slot) => {
              const savedSlot = savedSlots.get(slot.id);
              if (!savedSlot) return slot;
              if (
                savedSlot.isBooked &&
                !bookedSlotIds.has(savedSlot.id) &&
                !String(savedSlot.bookingId || '').startsWith('EXT-')
              ) {
                return slot;
              }
              return savedSlot;
            }),
            ratings: savedOffer.ratings?.length ? savedOffer.ratings : offer.ratings,
          };
        });
        const customOffers = parsed.offers
          .filter(
            (offer) =>
              memberIds.has(offer.mentorId) &&
              !seedOfferIds.has(offer.id)
          )
          .map((offer) => ({ ...offer }));
        const sanitized = {
          ...parsed,
          activeMemberId: memberIds.has(parsed.activeMemberId) ? parsed.activeMemberId : 'aryan',
          members: fresh.members,
          offers: [
            ...seedOffers,
            ...customOffers,
          ],
          bookings,
          transactions: parsed.transactions.filter(
            (transaction) => memberIds.has(transaction.memberId)
          ),
          notifications: (parsed.notifications || []).filter(
            (notification) => memberIds.has(notification.memberId)
          ),
        };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
        return sanitized;
      }
    }
  } catch {
    // Fall back to fresh seed state if localStorage is unavailable or corrupted
  }
  const initial = createInitialState(Date.now());
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  } catch {
    // Ignore storage quota errors
  }
  return initial;
}

function loadTheme() {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

export function SkillSwapProvider({ children }) {
  const [state, setState] = useState(() => loadPersistedState());
  const [darkMode, setDarkMode] = useState(() => loadTheme());
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState(null);

  // Persist state to localStorage on every change
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }, [state]);

  // Apply dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  // Keep UI clock fresh every 15s for countdowns & start-time transitions
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(interval);
  }, []);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (type, title, message) => {
    setToast({ id: Date.now(), type, title, message });
  };

  const activeMember = useMemo(
    () => state.members.find((m) => m.id === state.activeMemberId) || state.members[0],
    [state.members, state.activeMemberId]
  );

  const walletSummary = useMemo(
    () => getMemberWalletSummary(state, activeMember.id),
    [state, activeMember.id]
  );

  const memberNotifications = useMemo(
    () =>
      (state.notifications || [])
        .filter((n) => n.memberId === activeMember.id)
        .sort((a, b) => b.createdAt - a.createdAt),
    [state.notifications, activeMember.id]
  );

  const switchMember = (memberId) => {
    const target = state.members.find((m) => m.id === memberId);
    if (!target) return;
    setState((prev) => ({ ...prev, activeMemberId: memberId }));
    showToast('info', `Switched to ${target.name}`, `Viewing ${target.fullName}'s wallet, sessions, and mentor desk.`);
  };

  const bookSession = (offerId, slotId) => {
    const res = engineBookSession(
      state,
      { learnerId: activeMember.id, offerId, slotId },
      Date.now()
    );
    if (res.ok) {
      setState(res.state);
      showToast(
        'success',
        `Booking Confirmed (${res.booking.id})`,
        `Booked "${res.booking.skillTitle}" for ${res.booking.creditCost} credit${res.booking.creditCost === 1 ? '' : 's'}.`
      );
    } else {
      showToast('error', 'Booking Blocked', res.error);
    }
    return res;
  };

  const cancelBooking = (bookingId) => {
    const res = engineCancelBooking(
      state,
      { actorId: activeMember.id, bookingId },
      Date.now()
    );
    if (res.ok) {
      setState(res.state);
      showToast(
        'warning',
        'Session Cancelled',
        `Refunded ${res.refundAmount} credit${res.refundAmount === 1 ? '' : 's'} (${res.isFullRefund ? '100% ≥ 2h rule' : '50% < 2h rule'}) and reopened the slot.`
      );
    } else {
      showToast('error', 'Cancellation Blocked', res.error);
    }
    return res;
  };

  const completeBooking = (bookingId) => {
    const res = engineCompleteBooking(
      state,
      { actorId: activeMember.id, bookingId },
      Date.now()
    );
    if (res.ok) {
      setState(res.state);
      showToast(
        'success',
        'Session Completed',
        `+${res.transaction.amount} credit${res.transaction.amount === 1 ? '' : 's'} credited to your wallet.`
      );
    } else {
      showToast('error', 'Completion Blocked', res.error);
    }
    return res;
  };

  const rateBooking = (bookingId, rating, comment) => {
    const res = engineRateBooking(
      state,
      { actorId: activeMember.id, bookingId, rating, comment },
      Date.now()
    );
    if (res.ok) {
      setState(res.state);
      showToast('success', 'Rating Submitted', `Thank you for rating this session ${rating}/5 stars.`);
    } else {
      showToast('error', 'Rating Blocked', res.error);
    }
    return res;
  };

  const createOffer = (payload) => {
    const res = engineCreateOffer(
      state,
      { mentorId: activeMember.id, ...payload },
      Date.now()
    );
    if (res.ok) {
      setState(res.state);
      showToast(
        'success',
        'Skill Offer Published',
        `"${res.offer.title}" is now available in the Marketplace.`
      );
    } else {
      showToast('error', 'Offer Rejected', res.error);
    }
    return res;
  };

  const markNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.memberId === activeMember.id ? { ...n, read: true } : n
      ),
    }));
  };

  const resetDemoData = () => {
    const fresh = createInitialState(Date.now());
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage errors
    }
    showToast('info', 'Demo Data Restored', 'All demo members, credits, offers, and sessions have been reset to the starting state.');
  };

  const value = {
    state,
    now,
    activeMember,
    walletSummary,
    memberNotifications,
    darkMode,
    setDarkMode,
    toast,
    clearToast: () => setToast(null),
    showToast,
    switchMember,
    bookSession,
    cancelBooking,
    completeBooking,
    rateBooking,
    createOffer,
    markNotificationsRead,
    resetDemoData,
  };

  return <SkillSwapContext.Provider value={value}>{children}</SkillSwapContext.Provider>;
}

export function useSkillSwap() {
  const ctx = useContext(SkillSwapContext);
  if (!ctx) {
    throw new Error('useSkillSwap must be used within a SkillSwapProvider');
  }
  return ctx;
}
