import { describe, expect, it } from 'vitest';
import { createInitialState } from '../data/seedData';
import {
  bookSession,
  createOffer,
  getMemberWalletBalance,
  getMemberWalletSummary,
} from './skillSwapEngine';

describe('SkillSwap demo state', () => {
  const baseNow = new Date('2026-12-14T10:00:00Z').getTime();

  it('provides multiple fictional members and keeps Aryan active', () => {
    const state = createInitialState(baseNow);

    expect(state.members.length).toBeGreaterThan(1);
    expect(state.members[0].id).toBe('aryan');
    expect(state.activeMemberId).toBe('aryan');
    expect(getMemberWalletBalance(state, 'aryan')).toBe(10);
  });

  it('distributes offers across mentors in the member list', () => {
    const state = createInitialState(baseNow);
    const memberIds = new Set(state.members.map((member) => member.id));
    const mentorIds = new Set(state.offers.map((offer) => offer.mentorId));

    expect(state.offers.length).toBeGreaterThanOrEqual(12);
    expect(mentorIds.size).toBeGreaterThan(1);
    expect(state.offers.every((offer) => memberIds.has(offer.mentorId))).toBe(true);
    expect(state.offers.some((offer) => offer.mentorId === 'aryan')).toBe(true);
  });

  it('blocks self-booking Aryan-owned offers', () => {
    const state = createInitialState(baseNow);
    const res = bookSession(
      state,
      { learnerId: 'aryan', offerId: 'OFF-101', slotId: 'OFF-101-S1' },
      baseNow
    );

    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe('SELF_BOOKING');
  });

  it('books a peer offer and charges the learner, not the mentor', () => {
    const state = createInitialState(baseNow);
    const res = bookSession(
      state,
      { learnerId: 'aryan', offerId: 'OFF-103', slotId: 'OFF-103-S2' },
      baseNow
    );

    expect(res.ok).toBe(true);
    expect(res.booking.mentorId).toBe('dev');
    expect(getMemberWalletBalance(res.state, 'aryan')).toBe(7);
    expect(getMemberWalletBalance(res.state, 'dev')).toBe(10);
  });

  it('creates an Aryan offer and preserves wallet reconciliation', () => {
    const state = createInitialState(baseNow);
    const res = createOffer(
      state,
      {
        mentorId: 'aryan',
        title: 'Docker Basics',
        category: 'Web Development',
        description: 'Containers for students',
        level: 'Beginner',
        duration: 60,
        creditCost: 3,
        slotTimestamps: [baseNow + 3600000],
      },
      baseNow
    );

    expect(res.ok).toBe(true);
    expect(res.offer.mentorId).toBe('aryan');
    expect(getMemberWalletSummary(res.state, 'aryan').isReconciled).toBe(true);
  });

  it('survives JSON serialization', () => {
    const state = createInitialState(baseNow);
    const persisted = JSON.parse(JSON.stringify(state));

    expect(persisted.members.length).toBeGreaterThan(1);
    expect(persisted.activeMemberId).toBe('aryan');
    expect(getMemberWalletBalance(persisted, 'aryan')).toBe(10);
  });
});
