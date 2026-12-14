import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CalendarCheck,
  ChevronDown,
  Coins,
  Compass,
  GraduationCap,
  Search,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import { BOOKING_STATUS, ENROLLMENT_ID, ROLL_NUMBER } from '../config/constants';
import { useSkillSwap } from '../context/SkillSwapContext';
import BookingModal from '../components/BookingModal';
import CategoryIcon from '../components/CategoryIcon';
import { CATEGORY_STYLES, formatDateTime, formatTimeOnly } from '../utils/formatters';
import { getRecommendedOffers, getTopMentors } from '../utils/skillSwapEngine';

const FAQS = [
  {
    q: 'How do time credits work on SkillSwap?',
    a: 'Every member starts with 10 free time credits. When you book a peer session (1–5 credits), credits are deducted immediately and held until the mentor completes the session.',
  },
  {
    q: 'What is the 2-hour cancellation refund rule?',
    a: 'Cancel at least 2 hours before the session start time for a 100% credit refund. Cancel less than 2 hours before start for a 50% refund (rounded down). The slot immediately reopens.',
  },
  {
    q: 'How many active sessions can I hold at once?',
    a: 'Each learner can hold up to 3 active Booked sessions simultaneously, and overlapping time slots are automatically blocked.',
  },
  {
    q: 'When do mentors receive their earned credits?',
    a: 'Credits transfer to the mentor’s wallet with an Earning ledger entry only after the session start time has passed and the mentor marks it Completed in Mentor Desk.',
  },
];

export default function Dashboard() {
  const { state, now, activeMember, walletSummary } = useSkillSwap();
  const navigate = useNavigate();
  const [selectedOfferId, setSelectedOfferId] = useState(null);
  const [heroSearch, setHeroSearch] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  const memberBookings = state.bookings.filter((b) => b.learnerId === activeMember.id);
  const mentoringBookings = state.bookings.filter((b) => b.mentorId === activeMember.id);
  const upcomingLearnerSessions = memberBookings
    .filter((b) => b.status === BOOKING_STATUS.BOOKED)
    .sort((a, b) => a.startTime - b.startTime);
  const upcomingMentorSessions = mentoringBookings
    .filter((b) => b.status === BOOKING_STATUS.BOOKED)
    .sort((a, b) => a.startTime - b.startTime);

  const completedLearnedCount = memberBookings.filter(
    (b) => b.status === BOOKING_STATUS.COMPLETED
  ).length;
  const skillsOfferedCount = state.offers.filter(
    (o) => o.mentorId === activeMember.id
  ).length;

  const totalSessionsCount = memberBookings.length + mentoringBookings.length;
  const upcomingCombined = [
    ...upcomingLearnerSessions.map((b) => ({ ...b, roleLabel: 'Learning' })),
    ...upcomingMentorSessions.map((b) => ({ ...b, roleLabel: 'Mentoring' })),
  ].sort((a, b) => a.startTime - b.startTime);

  const recommendations = getRecommendedOffers(state, activeMember.id, now);
  const leaderboard = getTopMentors(state);

  // Average rating across all seeded + live offer ratings
  const allRatings = state.offers.flatMap((o) => o.ratings || []);
  const platformAvgRating =
    allRatings.length > 0
      ? (allRatings.reduce((s, r) => s + r.rating, 0) / allRatings.length).toFixed(1)
      : '4.9';

  const handleHeroSearchSubmit = (e) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/marketplace?q=${encodeURIComponent(q)}` : '/marketplace');
  };

  return (
    <div className="space-y-8">
      {/* Reference-Inspired Warm Cream Curved Hero */}
      <section className="relative overflow-hidden rounded-[2rem] border border-amber-100 bg-[#FCF4E8] px-6 pt-7 pb-14 shadow-sm sm:px-10 sm:pt-9 sm:pb-16 dark:border-slate-800 dark:bg-slate-900">
        {/* Subtle decorative floating shapes */}
        <div className="pointer-events-none absolute right-8 top-6 h-24 w-24 rounded-full bg-amber-300/20 blur-2xl" />
        <div className="pointer-events-none absolute left-10 bottom-12 h-28 w-28 rounded-full bg-orange-300/20 blur-2xl" />

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left Hero Copy + Search + Pill CTAs */}
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#27235C] shadow-2xs dark:bg-slate-800 dark:text-amber-300">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Welcome back, {activeMember.name}!
              </span>
              <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200">
                Roll Number: {ROLL_NUMBER}
              </span>
              <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200">
                Enrollment ID: {ENROLLMENT_ID}
              </span>
            </div>

            <h1 className="mt-5 font-display text-3xl font-extrabold leading-[1.15] tracking-tight text-[#27235C] sm:text-4xl lg:text-[42px] dark:text-white">
              <span className="text-amber-500">Teach</span> What you know
              <br />
              <span className="text-amber-500">Learn</span> what you love
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              SkillSwap is a peer-to-peer platform where students exchange skills using time credits instead of money.{' '}
              <span className="font-semibold text-[#27235C] dark:text-white">
                Share Your Skills. Grow Together.
              </span>
            </p>

            {/* Quick Skill Search Bar */}
            <form onSubmit={handleHeroSearchSubmit} className="mt-5 max-w-md">
              <div className="flex items-center rounded-full border border-amber-200/80 bg-white p-1.5 shadow-sm focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-400/20 dark:border-slate-700 dark:bg-slate-800">
                <Search className="ml-3 h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search skill here... (e.g. Python, Figma)"
                  aria-label="Search skill from dashboard"
                  className="min-w-0 flex-1 bg-transparent px-3 py-1.5 text-sm text-[#27235C] outline-none placeholder:text-slate-400 dark:text-white"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#27235C] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-amber-500 dark:bg-amber-500 dark:hover:bg-amber-600"
                >
                  Find
                </button>
              </div>
            </form>

            {/* Pill CTA Buttons */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-amber-500/25 transition hover:brightness-105"
              >
                <Compass className="h-4 w-4" />
                Explore Marketplace
              </Link>
              <Link
                to="/mentor-desk"
                className="inline-flex items-center gap-2 rounded-full border border-amber-400 bg-white px-6 py-2.5 text-sm font-bold text-amber-700 transition hover:bg-amber-50 dark:border-amber-600 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
              >
                <GraduationCap className="h-4 w-4" />
                Offer a Skill
              </Link>
            </div>
          </div>

          {/* Right Hero Student Visual + Floating Stat Cards */}
          <div className="relative mx-auto flex w-full max-w-md flex-col items-center justify-center lg:col-span-6">
            <div className="relative flex items-center justify-center">
              <div className="overflow-hidden rounded-3xl bg-[#FCF4E8] dark:rounded-full dark:border-4 dark:border-amber-500/30">
                <img
                  src="/hero-student.jpg"
                  alt="Smiling university student holding laptop and notebooks"
                  className="h-60 w-60 object-cover mix-blend-multiply sm:h-80 sm:w-80 dark:mix-blend-normal"
                />
              </div>

              {/* Floating Cards (sm+ viewports around portrait) */}
              <div className="absolute -left-8 top-6 hidden items-center gap-2.5 rounded-2xl border border-amber-100 bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur-xs sm:flex dark:border-slate-700 dark:bg-slate-800/95">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-950 dark:text-sky-300">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-display text-sm font-extrabold text-[#27235C] dark:text-white">
                    {state.offers.length}+
                  </p>
                  <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    Skills Shared
                  </p>
                </div>
              </div>

              <div className="absolute -right-6 top-10 hidden items-center gap-2.5 rounded-2xl border border-amber-100 bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur-xs sm:flex dark:border-slate-700 dark:bg-slate-800/95">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-300">
                  <Star className="h-4 w-4 fill-amber-500" />
                </div>
                <div>
                  <p className="font-display text-sm font-extrabold text-[#27235C] dark:text-white">
                    {platformAvgRating}
                  </p>
                  <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    Average Rating
                  </p>
                </div>
              </div>

              <div className="absolute -left-6 bottom-6 hidden items-center gap-2.5 rounded-2xl border border-amber-100 bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur-xs sm:flex dark:border-slate-700 dark:bg-slate-800/95">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300">
                  <Coins className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-display text-sm font-extrabold text-[#27235C] dark:text-white">
                    {walletSummary.balance} Cr
                  </p>
                  <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {activeMember.name}&apos;s Balance
                  </p>
                </div>
              </div>

              <div className="absolute -right-6 bottom-4 hidden items-center gap-2.5 rounded-2xl border border-amber-100 bg-white/95 px-3.5 py-2.5 shadow-lg backdrop-blur-xs sm:flex dark:border-slate-700 dark:bg-slate-800/95">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-display text-sm font-extrabold text-[#27235C] dark:text-white">
                    {state.members.length} {state.members.length === 1 ? 'Peer' : 'Peers'}
                  </p>
                  <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    Active Mentors
                  </p>
                </div>
              </div>
            </div>

            {/* Mobile 2x2 Grid for Hero Stat Badges (< sm) */}
            <div className="mt-4 grid w-full grid-cols-2 gap-2.5 sm:hidden">
              <div className="flex items-center gap-2 rounded-2xl border border-amber-100 bg-white/95 px-3 py-2 shadow-sm dark:border-slate-700 dark:bg-slate-800/95">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-600 dark:bg-sky-950 dark:text-sky-300">
                  <BookOpen className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xs font-extrabold text-[#27235C] dark:text-white">
                    {state.offers.length}+
                  </p>
                  <p className="truncate text-[10px] text-slate-500">Skills Shared</p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-amber-100 bg-white/95 px-3 py-2 shadow-sm dark:border-slate-700 dark:bg-slate-800/95">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-amber-500" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xs font-extrabold text-[#27235C] dark:text-white">
                    {platformAvgRating}
                  </p>
                  <p className="truncate text-[10px] text-slate-500">Average Rating</p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-amber-100 bg-white/95 px-3 py-2 shadow-sm dark:border-slate-700 dark:bg-slate-800/95">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300">
                  <Coins className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xs font-extrabold text-[#27235C] dark:text-white">
                    {walletSummary.balance} Cr
                  </p>
                  <p className="truncate text-[10px] text-slate-500">{activeMember.name}&apos;s Balance</p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-amber-100 bg-white/95 px-3 py-2 shadow-sm dark:border-slate-700 dark:bg-slate-800/95">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300">
                  <Users className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xs font-extrabold text-[#27235C] dark:text-white">
                    {state.members.length} {state.members.length === 1 ? 'Peer' : 'Peers'}
                  </p>
                  <p className="truncate text-[10px] text-slate-500">Active Mentors</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Reference Curved White Bottom Wave */}
        <svg
          viewBox="0 0 1440 70"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 w-full text-[#FCFCFD] sm:h-11 dark:text-slate-950"
        >
          <path
            fill="currentColor"
            d="M0,10 C360,72 1080,72 1440,10 L1440,70 L0,70 Z"
          />
        </svg>
      </section>

      {/* Member Activity Stat Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Available Credits</span>
            <Wallet className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#27235C] dark:text-white">
            {walletSummary.balance}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            +{walletSummary.totalEarned} earned · -{walletSummary.totalSpent} spent
          </p>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Total Sessions</span>
            <TrendingUp className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#27235C] dark:text-white">
            {totalSessionsCount}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Learner &amp; Mentor</p>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Upcoming</span>
            <CalendarCheck className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#27235C] dark:text-white">
            {upcomingCombined.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {upcomingLearnerSessions.length}/3 active bookings
          </p>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Skills Offered</span>
            <GraduationCap className="h-4 w-4 text-[#27235C] dark:text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#27235C] dark:text-white">
            {skillsOfferedCount}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Published by {activeMember.name}</p>
        </div>

        <div className="col-span-2 rounded-2xl border border-amber-100 bg-white p-4 shadow-2xs lg:col-span-1 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Skills Learned</span>
            <BookOpen className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#27235C] dark:text-white">
            {completedLearnedCount}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Completed sessions</p>
        </div>
      </section>

      {/* Reference-style Popular / Recommended Skills Section */}
      <section className="space-y-5">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-[#27235C] dark:text-white">
              Popular &amp; <span className="text-amber-500">Recommended Skills</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Curated for {activeMember.name} based on booked categories and top-rated peer mentors
            </p>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-700 transition hover:bg-amber-50 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-300"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recommendations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-amber-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            All peer offers are currently booked or owned by you. Check back soon!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {recommendations.map(({ offer, stats, reason }) => {
              const mentor = state.members.find((m) => m.id === offer.mentorId);
              const catStyle = CATEGORY_STYLES[offer.category] || CATEGORY_STYLES.Programming;
              return (
                <div
                  key={offer.id}
                  className="flex flex-col justify-between overflow-hidden rounded-3xl border border-amber-100/90 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-center justify-between bg-[#FFF8F0] px-5 py-4 dark:bg-slate-800/70">
                      <div className="flex items-center gap-2.5">
                        <CategoryIcon category={offer.category} />
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${catStyle.badge}`}>
                          {offer.category}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-amber-500 shadow-2xs dark:bg-slate-900">
                        <Star className="h-3.5 w-3.5 fill-amber-400" />
                        {stats.averageRating || 'New'}
                      </span>
                    </div>

                    <div className="p-5">
                      <span className="inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        {reason}
                      </span>
                      <h3 className="mt-2.5 line-clamp-2 font-display text-base font-bold text-[#27235C] dark:text-white">
                        {offer.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        With <span className="font-semibold text-[#27235C] dark:text-slate-200">{mentor?.name}</span> · {offer.duration} min · {offer.level}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                      {offer.creditCost} Cr · {stats.openSlotsCount} open
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedOfferId(offer.id)}
                      className="rounded-full bg-[#27235C] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-amber-500 dark:bg-amber-500 dark:hover:bg-amber-600"
                    >
                      Book Session
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Reference-style "Why Choose SkillSwap?" 3-step dashed circle process */}
      <section className="rounded-3xl border border-amber-100 bg-white p-6 shadow-2xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="text-center">
          <h2 className="font-display text-xl font-extrabold text-[#27235C] sm:text-2xl dark:text-white">
            Why Choose <span className="text-amber-500">SkillSwap?</span>
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Fair peer exchange backed by strict credit protection and verified sessions
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Find & Connect',
              desc: 'Explore student-led skills from Lakshya Chandra and other peers by category, level, cost, or rating.',
            },
            {
              step: '02',
              title: 'Plan & Exchange',
              desc: 'Credits deduct safely on booking. Cancel ≥2h early for a 100% refund or <2h for 50% rounded down.',
            },
            {
              step: '03',
              title: 'Learn & Teach',
              desc: 'Mentors earn credits only after session start time is marked Completed, keeping every credit honest.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="flex flex-col items-center rounded-3xl border border-dashed border-amber-300 bg-[#FFFDF9] p-6 text-center dark:border-slate-700 dark:bg-slate-800/40"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500 font-display text-sm font-extrabold text-white shadow-sm">
                {item.step}
              </span>
              <h3 className="mt-3 font-display text-base font-bold text-[#27235C] dark:text-white">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Main Workspace Grid: Upcoming Calendar + Analytics + Transactions + Leaderboard */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Upcoming Session Calendar Strip */}
          <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#27235C] dark:text-white">
                <Calendar className="h-4 w-4 text-amber-500" />
                Upcoming Session Calendar
              </h3>
              <Link
                to="/sessions"
                className="text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400"
              >
                Manage sessions
              </Link>
            </div>

            {upcomingCombined.length === 0 ? (
              <div className="mt-4 rounded-xl bg-[#FFF8F0] p-4 text-center text-xs text-slate-600 dark:bg-slate-800/40 dark:text-slate-400">
                No upcoming sessions on your calendar yet.{' '}
                <Link to="/marketplace" className="font-semibold text-amber-600 hover:underline dark:text-amber-400">
                  Book a skill session
                </Link>{' '}
                to get started!
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {upcomingCombined.slice(0, 4).map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-100/80 bg-[#FFFDF9] px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col items-center rounded-lg bg-[#27235C] px-2.5 py-1 text-white dark:bg-amber-500">
                        <span className="text-[10px] font-medium uppercase">
                          {new Date(b.startTime).toLocaleDateString([], { month: 'short' })}
                        </span>
                        <span className="text-sm font-extrabold leading-tight">
                          {new Date(b.startTime).getDate()}
                        </span>
                      </div>
                      <div>
                        <p className="font-bold text-[#27235C] dark:text-white">{b.skillTitle}</p>
                        <p className="text-slate-500 dark:text-slate-400">
                          {formatTimeOnly(b.startTime)} · {b.duration}m ·{' '}
                          {b.roleLabel === 'Learning' ? `Mentor: ${b.mentorName}` : `Learner: ${b.learnerName}`}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        b.roleLabel === 'Learning'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-indigo-100 text-[#27235C] dark:bg-indigo-950 dark:text-indigo-300'
                      }`}
                    >
                      {b.roleLabel}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Marketplace Category Coverage Analytics */}
          <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#27235C] dark:text-white">
                Marketplace Category Coverage
              </h3>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {state.offers.length} total offers
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.entries(
                state.offers.reduce((acc, o) => {
                  acc[o.category] = (acc[o.category] || 0) + 1;
                  return acc;
                }, {})
              ).map(([cat, count]) => (
                <div
                  key={cat}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-[#FFFDF9] p-2.5 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <CategoryIcon category={cat} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-[#27235C] dark:text-slate-200">
                      {cat}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {count} offer{count === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Reference-style Frequently Asked Questions */}
          <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-base font-bold text-[#27235C] dark:text-white">
              Frequently Asked <span className="text-amber-500">Questions</span>
            </h3>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-3 text-left text-xs font-bold text-[#27235C] dark:text-white"
                    >
                      <span>{item.q}</span>
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-slate-800 dark:text-amber-400">
                        <ChevronDown className={`h-3.5 w-3.5 transition ${isOpen ? 'rotate-180' : ''}`} />
                      </span>
                    </button>
                    {isOpen && (
                      <p className="mt-1.5 pr-8 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Recent Transactions & Top Mentor Leaderboard */}
        <aside className="space-y-6">
          <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#27235C] dark:text-white">
                Recent Transactions
              </h3>
              <Link
                to="/wallet"
                className="text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400"
              >
                Full ledger
              </Link>
            </div>

            {walletSummary.transactions.length === 0 ? (
              <p className="mt-4 rounded-xl bg-[#FFF8F0] p-4 text-center text-xs text-slate-500 dark:bg-slate-800/40 dark:text-slate-400">
                No transactions yet. Book a session or mentor a peer to see ledger entries.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {walletSummary.transactions.slice(0, 4).map((txn) => (
                  <div
                    key={txn.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2.5 text-xs dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#27235C] dark:text-slate-200">
                        {txn.sessionTitle}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {txn.type} · {formatDateTime(txn.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-xs font-bold ${
                        txn.amount > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : txn.amount < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-500'
                      }`}
                    >
                      {txn.amount > 0 ? `+${txn.amount}` : txn.amount} cr
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              <h3 className="text-sm font-bold text-[#27235C] dark:text-white">
                Top Mentor Leaderboard
              </h3>
            </div>

            <div className="mt-3 space-y-2.5">
              {leaderboard.map((entry, idx) => (
                <div
                  key={entry.member.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#FFFDF9] px-3 py-2 text-xs dark:bg-slate-800/40"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-800 dark:bg-slate-700 dark:text-slate-200">
                      {idx + 1}
                    </span>
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br ${entry.member.avatarBg} text-[10px] font-bold text-white`}
                    >
                      {entry.member.initials}
                    </div>
                    <div>
                      <p className="font-bold text-[#27235C] dark:text-white">{entry.member.name}</p>
                      <p className="text-[10px] text-slate-500">
                        {entry.completedCount} completed · {entry.creditsEarned} cr earned
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-500">
                    <Award className="h-3.5 w-3.5" />
                    {entry.avgRating || '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {selectedOfferId && (
        <BookingModal offerId={selectedOfferId} onClose={() => setSelectedOfferId(null)} />
      )}
    </div>
  );
}
