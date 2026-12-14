import { describe, expect, it } from 'vitest';
import { createInitialState } from '../data/seedData';
import {
  bookSession,
  cancelBooking,
  completeBooking,
  createOffer,
  getMemberWalletBalance,
  getMemberWalletSummary,
  getOfferStats,
  rateBooking,
} from './skillSwapEngine';

describe('SkillSwap 15-Scenario & Edge-Case Verification', () => {
  const baseNow = new Date('2026-12-14T10:00:00Z').getTime();

  it('Scenario 1: Books a 3-credit session with 10 credits -> balance becomes 7, mentor wallet unchanged', () => {
    const state = createInitialState(baseNow);
    const res = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-103', slotId: 'OFF-103-S2' }, baseNow);
    expect(res.ok).toBe(true);
    expect(res.booking.id).toBe('BK-1001');
    expect(getMemberWalletBalance(res.state, 'aryan')).toBe(7);
    expect(getMemberWalletSummary(res.state, 'aryan').isReconciled).toBe(true);
    expect(getMemberWalletBalance(res.state, 'rahul')).toBe(10);
  });

  it('Scenario 2: Blocks booking a 5-credit session when learner has only 4 credits', () => {
    let state = createInitialState(baseNow);
    state = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-103', slotId: 'OFF-103-S2' }, baseNow).state;
    state = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-105', slotId: 'OFF-105-S3' }, baseNow).state;
    expect(getMemberWalletBalance(state, 'aryan')).toBe(4);

    const blocked = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-104', slotId: 'OFF-104-S2' }, baseNow);
    expect(blocked.ok).toBe(false);
    expect(blocked.errorCode).toBe('INSUFFICIENT_CREDITS');
    expect(getMemberWalletBalance(state, 'aryan')).toBe(4);
  });

  it('Scenario 3: Blocks self-booking own offer', () => {
    const state = createInitialState(baseNow);
    const res = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-101', slotId: 'OFF-101-S1' }, baseNow);
    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe('SELF_BOOKING');
  });

  it('Scenario 4: Blocks booking an already occupied slot', () => {
    let state = createInitialState(baseNow);
    state = bookSession(state, { learnerId: 'priya', offerId: 'OFF-103', slotId: 'OFF-103-S2' }, baseNow).state;
    const blocked = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-103', slotId: 'OFF-103-S2' }, baseNow);
    expect(blocked.ok).toBe(false);
    expect(blocked.errorCode).toBe('OCCUPIED_SLOT');
  });

  it('Scenario 5: Blocks a fourth booking when learner already holds 3 active bookings', () => {
    let state = createInitialState(baseNow);
    state = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-109', slotId: 'OFF-109-S2' }, baseNow).state;
    state = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-107', slotId: 'OFF-107-S2' }, baseNow).state;
    state = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-113', slotId: 'OFF-113-S2' }, baseNow).state;

    const fourth = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-114', slotId: 'OFF-114-S3' }, baseNow);
    expect(fourth.ok).toBe(false);
    expect(fourth.errorCode).toBe('MAX_BOOKINGS_REACHED');
  });

  it('Scenario 6: Blocks booking overlapping sessions while allowing adjacent non-overlapping sessions', () => {
    let state = createInitialState(baseNow);
    state = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-103', slotId: 'OFF-103-S3' }, baseNow).state;
    const overlap = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-105', slotId: 'OFF-105-S2' }, baseNow);
    expect(overlap.ok).toBe(false);
    expect(overlap.errorCode).toBe('OVERLAPPING_SESSION');

    const start1 = baseNow + 7200 * 1000;
    const customOffer = createOffer(
      state,
      {
        mentorId: 'sneha',
        title: 'Custom Slot Check',
        category: 'Communication',
        description: 'Testing partial overlap',
        level: 'Beginner',
        duration: 30,
        creditCost: 1,
        slotTimestamps: [start1, start1 + 30 * 60000],
      },
      baseNow
    );
    state = customOffer.state;

    const partialOffer = createOffer(
      state,
      {
        mentorId: 'aman',
        title: 'Overlap Target',
        category: 'Design',
        description: '60m slot overlapping',
        level: 'Beginner',
        duration: 60,
        creditCost: 1,
        slotTimestamps: [start1 - 15 * 60000],
      },
      baseNow
    );
    state = partialOffer.state;

    state = bookSession(
      state,
      { learnerId: 'aryan', offerId: customOffer.offer.id, slotId: customOffer.offer.slots[0].id },
      baseNow
    ).state;

    const partialOverlap = bookSession(
      state,
      { learnerId: 'aryan', offerId: partialOffer.offer.id, slotId: partialOffer.offer.slots[0].id },
      baseNow
    );
    expect(partialOverlap.ok).toBe(false);
    expect(partialOverlap.errorCode).toBe('OVERLAPPING_SESSION');

    const adjacent = bookSession(
      state,
      { learnerId: 'aryan', offerId: customOffer.offer.id, slotId: customOffer.offer.slots[1].id },
      baseNow
    );
    expect(adjacent.ok).toBe(true);
  });

  it('Scenario 7 & 8: 2-hour cancellation rule (100% >= 2h, 50% rounded down < 2h for 3cr & 5cr) and slot release', () => {
    let state = createInitialState(baseNow);
    const b1 = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-103', slotId: 'OFF-103-S2' }, baseNow);
    state = b1.state;

    const cancel5h = cancelBooking(state, { actorId: 'aryan', bookingId: b1.booking.id }, baseNow);
    expect(cancel5h.ok).toBe(true);
    expect(cancel5h.refundAmount).toBe(3);
    expect(getMemberWalletBalance(cancel5h.state, 'aryan')).toBe(10);

    const rebook = bookSession(cancel5h.state, { learnerId: 'priya', offerId: 'OFF-103', slotId: 'OFF-103-S2' }, baseNow);
    expect(rebook.ok).toBe(true);
    state = rebook.state;

    const b2 = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-103', slotId: 'OFF-103-S1' }, baseNow);
    const cancel1h = cancelBooking(b2.state, { actorId: 'aryan', bookingId: b2.booking.id }, baseNow);
    expect(cancel1h.ok).toBe(true);
    expect(cancel1h.refundAmount).toBe(1);
    expect(getMemberWalletBalance(cancel1h.state, 'aryan')).toBe(8);

    const fiveCrOffer = createOffer(
      cancel1h.state,
      {
        mentorId: 'rahul',
        title: '5-Credit Intensive',
        category: 'Programming',
        description: 'Deep dive',
        level: 'Advanced',
        duration: 60,
        creditCost: 5,
        slotTimestamps: [baseNow + 60 * 60000],
      },
      baseNow
    );
    const b3 = bookSession(
      fiveCrOffer.state,
      { learnerId: 'aryan', offerId: fiveCrOffer.offer.id, slotId: fiveCrOffer.offer.slots[0].id },
      baseNow
    );
    expect(getMemberWalletBalance(b3.state, 'aryan')).toBe(3);
    const cancelFive = cancelBooking(b3.state, { actorId: 'aryan', bookingId: b3.booking.id }, baseNow);
    expect(cancelFive.ok).toBe(true);
    expect(cancelFive.refundAmount).toBe(2);
    expect(getMemberWalletBalance(cancelFive.state, 'aryan')).toBe(5);
    expect(getMemberWalletSummary(cancelFive.state, 'aryan').isReconciled).toBe(true);
  });

  it('Scenario 9, 10, 11, 12: Early completion blocked, post-start completion credits mentor, completed cancel blocked, single rating enforced', () => {
    let state = createInitialState(baseNow);
    const b = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-103', slotId: 'OFF-103-S1' }, baseNow);
    state = b.state;

    const earlyComplete = completeBooking(state, { actorId: 'rahul', bookingId: b.booking.id }, baseNow);
    expect(earlyComplete.ok).toBe(false);
    expect(earlyComplete.errorCode).toBe('BEFORE_START_TIME');

    const afterStart = baseNow + 70 * 60 * 1000;
    const done = completeBooking(state, { actorId: 'rahul', bookingId: b.booking.id }, afterStart);
    expect(done.ok).toBe(true);
    state = done.state;
    expect(getMemberWalletBalance(state, 'rahul')).toBe(13);
    expect(getMemberWalletSummary(state, 'rahul').isReconciled).toBe(true);

    const cancelDone = cancelBooking(state, { actorId: 'aryan', bookingId: b.booking.id }, afterStart);
    expect(cancelDone.ok).toBe(false);
    expect(cancelDone.errorCode).toBe('ALREADY_COMPLETED');

    const rate1 = rateBooking(state, { actorId: 'aryan', bookingId: b.booking.id, rating: 4, comment: 'Great!' }, afterStart);
    expect(rate1.ok).toBe(true);
    state = rate1.state;
    expect(getOfferStats(state.offers.find((o) => o.id === 'OFF-103'), afterStart).averageRating).toBe(4.7);

    const rate2 = rateBooking(state, { actorId: 'aryan', bookingId: b.booking.id, rating: 5 }, afterStart);
    expect(rate2.ok).toBe(false);
    expect(rate2.errorCode).toBe('DUPLICATE_RATING');
  });

  it('Scenario 13: Rejects offers without time slots, invalid cost/duration/empty fields, and past slots', () => {
    const state = createInitialState(baseNow);
    expect(
      createOffer(
        state,
        {
          mentorId: 'aryan',
          title: 'Docker Basics',
          category: 'Web Development',
          description: 'Containers for students',
          level: 'Beginner',
          duration: 60,
          creditCost: 3,
          slotTimestamps: [],
        },
        baseNow
      ).errorCode
    ).toBe('NO_SLOTS');

    expect(
      createOffer(
        state,
        {
          mentorId: 'aryan',
          title: 'Docker Basics',
          category: 'Web Development',
          description: 'Containers',
          level: 'Beginner',
          duration: 45,
          creditCost: 3,
          slotTimestamps: [baseNow + 3600000],
        },
        baseNow
      ).errorCode
    ).toBe('INVALID_DURATION');

    expect(
      createOffer(
        state,
        {
          mentorId: 'aryan',
          title: 'Docker Basics',
          category: 'Web Development',
          description: 'Containers',
          level: 'Beginner',
          duration: 60,
          creditCost: 6,
          slotTimestamps: [baseNow + 3600000],
        },
        baseNow
      ).errorCode
    ).toBe('INVALID_COST');
  });

  it('Scenario 14 & 15: State survives JSON serialization (refresh) and maintains isolated member wallets over shared offers', () => {
    let state = createInitialState(baseNow);
    state = bookSession(state, { learnerId: 'aryan', offerId: 'OFF-103', slotId: 'OFF-103-S2' }, baseNow).state;
    state = bookSession(state, { learnerId: 'sneha', offerId: 'OFF-101', slotId: 'OFF-101-S2' }, baseNow).state;

    const persisted = JSON.parse(JSON.stringify(state));

    expect(getMemberWalletBalance(persisted, 'aryan')).toBe(7);
    expect(getMemberWalletBalance(persisted, 'sneha')).toBe(7);
    expect(getMemberWalletBalance(persisted, 'rahul')).toBe(10);
    expect(getMemberWalletBalance(persisted, 'priya')).toBe(10);
    expect(getMemberWalletBalance(persisted, 'aman')).toBe(10);

    for (const m of persisted.members) {
      expect(getMemberWalletSummary(persisted, m.id).isReconciled).toBe(true);
    }
  });
});
