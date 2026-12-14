import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Download,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { TRANSACTION_TYPES } from '../config/constants';
import { useSkillSwap } from '../context/SkillSwapContext';
import { formatDateTime } from '../utils/formatters';

const TXN_BADGES = {
  [TRANSACTION_TYPES.BOOKING]: {
    pill: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    icon: ArrowUpRight,
  },
  [TRANSACTION_TYPES.REFUND]: {
    pill: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    icon: RefreshCw,
  },
  [TRANSACTION_TYPES.EARNING]: {
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    icon: ArrowDownLeft,
  },
};

export default function WalletPage() {
  const { activeMember, walletSummary, showToast } = useSkillSwap();
  const [typeFilter, setTypeFilter] = useState('All');

  const filteredTransactions = useMemo(() => {
    if (typeFilter === 'All') return walletSummary.transactions;
    return walletSummary.transactions.filter((t) => t.type === typeFilter);
  }, [walletSummary.transactions, typeFilter]);

  const handleExportCsv = () => {
    const headers = [
      'Transaction ID',
      'Date & Time',
      'Type',
      'Credit Amount',
      'Booking ID',
      'Session',
      'Updated Balance',
      'Note',
    ];
    const rows = walletSummary.transactions.map((t) => [
      t.id,
      new Date(t.createdAt).toISOString(),
      t.type,
      t.amount,
      t.bookingId || '',
      `"${(t.sessionTitle || '').replace(/"/g, '""')}"`,
      t.balanceAfter,
      `"${(t.note || '').replace(/"/g, '""')}"`,
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `skillswap-ledger-${activeMember.id}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('success', 'Ledger Exported', `Downloaded CSV statement for ${activeMember.name}.`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4E6] px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
            <Wallet className="h-3.5 w-3.5 text-amber-500" /> Credit Wallet &amp; Ledger
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-[#27235C] sm:text-3xl dark:text-white">
            {activeMember.name}&apos;s <span className="text-amber-500">Time-Credit Wallet</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Every credit change is recorded in an immutable ledger. Balance always equals Starting Credits + Sum of Transactions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Download className="h-4 w-4" />
          Export CSV Ledger
        </button>
      </div>

      {/* Wallet Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#27235C] via-[#342F75] to-[#463F96] p-5 text-white shadow-lg shadow-[#27235C]/20">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-200">
            <span>Current Credit Balance</span>
            <Coins className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold">
            {walletSummary.balance} <span className="text-base font-medium text-amber-200">Cr</span>
          </p>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-amber-100">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
            <span>
              {walletSummary.isReconciled ? 'Ledger reconciled' : 'Reconciliation check'}:{' '}
              {walletSummary.startingCredits} + ({walletSummary.ledgerSum >= 0 ? `+${walletSummary.ledgerSum}` : walletSummary.ledgerSum}) = {walletSummary.balance}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total Credits Earned
          </span>
          <p className="mt-2 font-display text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
            +{walletSummary.totalEarned}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Credited after mentoring sessions complete
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Total Credits Spent
          </span>
          <p className="mt-2 font-display text-3xl font-extrabold text-rose-600 dark:text-rose-400">
            -{walletSummary.totalSpent}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Deducted immediately on booking
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Cancellation Refunds
          </span>
          <p className="mt-2 font-display text-3xl font-extrabold text-amber-600 dark:text-amber-400">
            +{walletSummary.totalRefunded}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            100% (≥2h) or 50% rounded down (&lt;2h)
          </p>
        </div>
      </section>

      {/* Ledger Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center dark:border-slate-800">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Transaction Ledger ({filteredTransactions.length})
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" /> Verified
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['All', TRANSACTION_TYPES.BOOKING, TRANSACTION_TYPES.REFUND, TRANSACTION_TYPES.EARNING].map(
              (type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    typeFilter === type
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {type}
                </button>
              )
            )}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              No {typeFilter === 'All' ? '' : `${typeFilter.toLowerCase()} `}transactions yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {activeMember.name} starts with {walletSummary.startingCredits} credits. Book or complete a session to see entries here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Transaction ID</th>
                  <th className="px-5 py-3.5">Date &amp; Time</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Related Session</th>
                  <th className="px-5 py-3.5 text-right">Amount</th>
                  <th className="px-5 py-3.5 text-right">Updated Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTransactions.map((txn) => {
                  const badge = TXN_BADGES[txn.type] || TXN_BADGES[TRANSACTION_TYPES.BOOKING];
                  const Icon = badge.icon;
                  return (
                    <tr
                      key={txn.id}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono font-bold text-slate-700 dark:text-slate-200">
                        {txn.id}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-500 dark:text-slate-400">
                        {formatDateTime(txn.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.pill}`}
                        >
                          <Icon className="h-3 w-3" />
                          {txn.type}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {txn.sessionTitle}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {txn.bookingId} · {txn.note}
                        </p>
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3.5 text-right font-mono text-sm font-bold ${
                          txn.amount > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : txn.amount < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-500'
                        }`}
                      >
                        {txn.amount > 0 ? `+${txn.amount}` : txn.amount} Cr
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {txn.balanceAfter} Cr
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
