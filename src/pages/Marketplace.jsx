import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  Clock,
  Coins,
  Filter,
  Search,
  Sparkles,
  Star,
  Users,
  XCircle,
} from 'lucide-react';
import { CATEGORIES, DIFFICULTY_LEVELS } from '../config/constants';
import { useSkillSwap } from '../context/SkillSwapContext';
import BookingModal from '../components/BookingModal';
import CategoryIcon from '../components/CategoryIcon';
import { CATEGORY_STYLES, LEVEL_STYLES } from '../utils/formatters';
import { getOfferStats } from '../utils/skillSwapEngine';

export default function Marketplace() {
  const { state, now, activeMember } = useSkillSwap();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [sortBy, setSortBy] = useState('featured');
  const [selectedOfferId, setSelectedOfferId] = useState(null);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null && qParam !== searchQuery) {
      setSearchQuery(qParam);
    }
  }, [searchParams]);

  const enrichedOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = state.offers
      .map((offer) => {
        const mentor = state.members.find((m) => m.id === offer.mentorId);
        const stats = getOfferStats(offer, now);
        return {
          offer,
          mentor,
          stats,
        };
      })
      .filter(({ offer, mentor }) => {
        if (selectedCategory !== 'All' && offer.category !== selectedCategory) {
          return false;
        }
        if (selectedLevel !== 'All' && offer.level !== selectedLevel) {
          return false;
        }
        if (q) {
          const titleMatch = offer.title.toLowerCase().includes(q);
          const mentorMatch = (mentor?.name || '').toLowerCase().includes(q) || (mentor?.fullName || '').toLowerCase().includes(q);
          if (!titleMatch && !mentorMatch) {
            return false;
          }
        }
        return true;
      });

    if (sortBy === 'cost-asc') {
      list.sort((a, b) => a.offer.creditCost - b.offer.creditCost || b.stats.averageRating - a.stats.averageRating);
    } else if (sortBy === 'cost-desc') {
      list.sort((a, b) => b.offer.creditCost - a.offer.creditCost || b.stats.averageRating - a.stats.averageRating);
    } else if (sortBy === 'rating-desc') {
      list.sort((a, b) => b.stats.averageRating - a.stats.averageRating || b.stats.ratingCount - a.stats.ratingCount);
    }

    return list;
  }, [state.offers, state.members, now, searchQuery, selectedCategory, selectedLevel, sortBy]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedLevel !== 'All' ||
    sortBy !== 'featured';

  const clearAll = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setSortBy('featured');
    if (searchParams.has('q')) {
      setSearchParams({});
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4E6] px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Skill Marketplace
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-[#27235C] sm:text-3xl dark:text-white">
            Learn from <span className="text-amber-500">Peer Mentors</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Browse {state.offers.length} peer-led sessions. Pay with time credits—no money required.
          </p>
        </div>

        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Showing <span className="font-bold text-slate-900 dark:text-white">{enrichedOffers.length}</span> of{' '}
          {state.offers.length} offers
        </div>
      </div>

      {/* Search, Filters & Sort Controls */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search by title or mentor */}
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skill title or mentor name..."
              aria-label="Search skill title or mentor name"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900"
            />
          </div>

          {/* Category filter */}
          <div className="relative md:col-span-3">
            <Filter className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-8 text-sm font-medium text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty level filter */}
          <div className="md:col-span-2">
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              aria-label="Filter by difficulty level"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="All">All Levels</option>
              {DIFFICULTY_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {/* Sort dropdown */}
          <div className="relative md:col-span-3">
            <ArrowUpDown className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort offers"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="featured">Sort: Featured</option>
              <option value="cost-asc">Lowest Credit Cost</option>
              <option value="cost-desc">Highest Credit Cost</option>
              <option value="rating-desc">Highest Rating</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400">
              Active filters applied
            </span>
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <XCircle className="h-3.5 w-3.5" /> Reset Filters
            </button>
          </div>
        )}
      </section>

      {/* Offer Grid or Empty State */}
      {enrichedOffers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
            <Search className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
            No matching skill offers found
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Try adjusting your search keywords, category, or difficulty filter to discover more peer mentors.
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {enrichedOffers.map(({ offer, mentor, stats }) => {
            const isOwnOffer = offer.mentorId === activeMember.id;
            const catStyle = CATEGORY_STYLES[offer.category] || CATEGORY_STYLES.Programming;
            const levelStyle = LEVEL_STYLES[offer.level] || LEVEL_STYLES.Beginner;

            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className={`h-1.5 w-full bg-gradient-to-r ${catStyle.accent}`} />

                  <div className="p-5">
                    {/* Badges Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${catStyle.badge}`}>
                          {offer.category}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${levelStyle}`}>
                          {offer.level}
                        </span>
                      </div>

                      {stats.isFullyBooked ? (
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                          Fully Booked
                        </span>
                      ) : isOwnOffer ? (
                        <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          Your Offer
                        </span>
                      ) : null}
                    </div>

                    {/* Title & Category Icon */}
                    <div className="mt-3 flex items-start gap-3">
                      <CategoryIcon category={offer.category} />
                      <div className="min-w-0">
                        <h2 className="font-display text-lg font-bold leading-snug text-slate-900 dark:text-white">
                          {offer.title}
                        </h2>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {offer.description}
                        </p>
                      </div>
                    </div>

                    {/* Mentor Row */}
                    <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/50">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${
                            mentor?.avatarBg || 'from-blue-600 to-indigo-600'
                          } text-xs font-bold text-white`}
                        >
                          {mentor?.initials || 'M'}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {mentor?.name || 'Mentor'}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {mentor?.role || 'Peer Mentor'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                        <Star className="h-4 w-4 fill-amber-400" />
                        <span>{stats.ratingCount > 0 ? stats.averageRating : 'New'}</span>
                        {stats.ratingCount > 0 && (
                          <span className="font-normal text-slate-400">({stats.ratingCount})</span>
                        )}
                      </div>
                    </div>

                    {/* Metadata */}
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="rounded-xl border border-slate-100 py-2 dark:border-slate-800">
                        <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
                          <Clock className="h-3 w-3" /> Duration
                        </div>
                        <p className="mt-0.5 font-bold text-slate-800 dark:text-slate-200">
                          {offer.duration} min
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-100 py-2 dark:border-slate-800">
                        <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
                          <Coins className="h-3 w-3" /> Cost
                        </div>
                        <p className="mt-0.5 font-bold text-indigo-600 dark:text-indigo-400">
                          {offer.creditCost} {offer.creditCost === 1 ? 'Cr' : 'Cr'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-100 py-2 dark:border-slate-800">
                        <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
                          <Users className="h-3 w-3" /> Slots
                        </div>
                        <p
                          className={`mt-0.5 font-bold ${
                            stats.isFullyBooked
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {stats.isFullyBooked ? '0 open' : `${stats.openSlotsCount} open`}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Footer Button */}
                <div className="border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
                  {stats.isFullyBooked ? (
                    <button
                      type="button"
                      disabled
                      className="w-full cursor-not-allowed rounded-full bg-slate-100 py-2.5 text-sm font-bold text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                    >
                      Fully Booked
                    </button>
                  ) : isOwnOffer ? (
                    <button
                      type="button"
                      onClick={() => setSelectedOfferId(offer.id)}
                      className="w-full rounded-full border border-amber-300 bg-[#FFF4E6] py-2.5 text-sm font-bold text-amber-800 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    >
                      Your Offer (View Slots)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedOfferId(offer.id)}
                      className="w-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 py-2.5 text-sm font-bold text-white shadow-sm shadow-amber-500/20 transition hover:brightness-105"
                    >
                      Book Session
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedOfferId && (
        <BookingModal offerId={selectedOfferId} onClose={() => setSelectedOfferId(null)} />
      )}
    </div>
  );
}
