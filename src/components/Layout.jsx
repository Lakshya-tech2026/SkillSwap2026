import { useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Bell,
  CalendarCheck,
  CheckCheck,
  ChevronDown,
  Coins,
  Compass,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { getMemberWalletBalance } from '../utils/skillSwapEngine';
import ConfirmDialog from './ConfirmDialog';
import Toast from './Toast';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/marketplace', label: 'Skill Marketplace', icon: Compass },
  { to: '/wallet', label: 'My Wallet', icon: Wallet },
  { to: '/sessions', label: 'My Sessions', icon: CalendarCheck },
  { to: '/mentor-desk', label: 'Mentor Desk', icon: GraduationCap },
];

export default function Layout({ children }) {
  const {
    state,
    activeMember,
    walletSummary,
    memberNotifications,
    darkMode,
    setDarkMode,
    switchMember,
    markNotificationsRead,
    resetDemoData,
  } = useSkillSwap();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const notifRef = useRef(null);
  const memberRef = useRef(null);

  const unreadCount = memberNotifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (memberRef.current && !memberRef.current.contains(e.target)) {
        setMemberOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const SidebarContent = ({ onNavigate }) => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {/* Brand Logo */}
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#27235C] dark:text-white">
              Skill<span className="text-amber-500">Swap</span>
            </span>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Share Your Skills. Grow Together.
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="mt-6 space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25'
                    : 'text-[#27235C]/80 hover:bg-[#FFF4E6] hover:text-[#27235C] dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Bottom Current Member Profile Card + Reset */}
      <div className="space-y-3 border-t border-amber-100 pt-4 dark:border-slate-800">
        <div className="rounded-2xl border border-amber-200/70 bg-[#FFF8F0] p-3 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${activeMember.avatarBg} text-xs font-bold text-white`}
            >
              {activeMember.initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#27235C] dark:text-white">
                {activeMember.fullName}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {activeMember.role}
              </p>
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1">
            {activeMember.skills.map((s) => (
              <span
                key={s}
                className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#27235C]/80 shadow-2xs dark:bg-slate-900 dark:text-slate-300"
              >
                {s}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setResetDialogOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-rose-900 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Data
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FCFCFD] text-[#27235C] dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-amber-100/90 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
        <SidebarContent />
      </aside>

      {/* Mobile Slide-Out Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white shadow-2xl dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileMenuOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-20 border-b border-amber-100/80 bg-[#FFF9F2]/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="shrink-0 rounded-xl border border-amber-200/80 bg-white p-1.5 text-[#27235C] hover:bg-amber-50 sm:p-2 lg:hidden dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-1.5 lg:hidden">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <span className="hidden font-display text-base font-extrabold text-[#27235C] sm:inline dark:text-white">
                  Skill<span className="text-amber-500">Swap</span>
                </span>
              </div>

              <div className="hidden text-xs font-medium text-slate-500 lg:block dark:text-slate-400">
                Peer Skill Exchange · No login required
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              {/* Credit Balance Indicator */}
              <NavLink
                to="/wallet"
                title="View Credit Wallet"
                className="flex items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 sm:gap-1.5 sm:px-3.5 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-950"
              >
                <Coins className="h-3.5 w-3.5 shrink-0 text-amber-600 sm:h-4 sm:w-4 dark:text-amber-400" />
                <span>{walletSummary.balance}</span>
                <span className="hidden sm:inline">Credits</span>
              </NavLink>

              {/* Member Switcher Dropdown */}
              <div className="relative" ref={memberRef}>
                <button
                  type="button"
                  onClick={() => setMemberOpen((v) => !v)}
                  aria-label="Switch demo member"
                  aria-expanded={memberOpen}
                  className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs font-semibold text-[#27235C] shadow-2xs transition hover:border-amber-300 hover:bg-amber-50/40 sm:gap-2 sm:px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-amber-700"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${activeMember.avatarBg} text-[10px] font-bold text-white`}
                  >
                    {activeMember.initials}
                  </span>
                  <span className="max-w-[56px] truncate sm:max-w-none">{activeMember.name}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </button>

                {memberOpen && (
                  <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-amber-100 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="px-3 py-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                      Switch Demo Member
                    </div>
                    {state.members.map((member) => {
                      const isCurrent = member.id === activeMember.id;
                      const bal = getMemberWalletBalance(state, member.id);
                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => {
                            switchMember(member.id);
                            setMemberOpen(false);
                          }}
                          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                            isCurrent
                              ? 'bg-[#FFF4E6] text-[#27235C] dark:bg-amber-950/50 dark:text-amber-100'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${member.avatarBg} text-xs font-bold text-white`}
                          >
                            {member.initials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold">{member.name}</span>
                              <span className="rounded-full bg-amber-100/80 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-slate-800 dark:text-amber-300">
                                {bal} cr
                              </span>
                            </div>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {member.skills.join(' · ')}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Notifications Dropdown */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                  className="relative rounded-full border border-slate-200 bg-white p-2 text-[#27235C] transition hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <Bell className="h-4.5 w-4.5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-amber-100 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                      <span className="text-xs font-bold text-[#27235C] dark:text-white">
                        Notifications ({activeMember.name})
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markNotificationsRead}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 hover:underline dark:text-amber-400"
                        >
                          <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                      {memberNotifications.length === 0 ? (
                        <p className="p-6 text-center text-xs text-slate-500">
                          No notifications yet for {activeMember.name}.
                        </p>
                      ) : (
                        memberNotifications.slice(0, 12).map((n) => (
                          <div
                            key={n.id}
                            className={`px-4 py-3 text-xs ${
                              !n.read ? 'bg-[#FFF8F0] dark:bg-amber-950/20' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#27235C] dark:text-white">
                                {n.title}
                              </span>
                              {!n.read && (
                                <span className="h-2 w-2 rounded-full bg-amber-500" />
                              )}
                            </div>
                            <p className="mt-0.5 text-slate-600 dark:text-slate-300">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Dark Mode Toggle */}
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="rounded-full border border-slate-200 bg-white p-2 text-[#27235C] transition hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                {darkMode ? <Sun className="h-4.5 w-4.5 text-amber-400" /> : <Moon className="h-4.5 w-4.5" />}
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-16 sm:px-6">
          {children}
        </main>

        {/* Reference-style Deep Navy Footer */}
        <footer className="mt-auto bg-[#25234A] px-6 py-8 pb-24 text-white lg:pb-8 dark:bg-slate-900">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <span className="font-display text-base font-extrabold">
                  Skill<span className="text-amber-400">Swap</span>
                </span>
                <p className="text-[11px] text-slate-300">Share Your Skills. Grow Together.</p>
              </div>
            </div>
            <p className="text-center text-xs text-slate-300">
              Teach one hour. Learn one hour. Every time credit is reconciled in your ledger.
            </p>
          </div>
        </footer>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-amber-100 bg-white/95 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
                  isActive
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5" />
              <span className="truncate px-1">{label.replace('Skill ', '').replace('My ', '')}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <ConfirmDialog
        open={resetDialogOpen}
        title="Reset Demo Data?"
        message="This will restore all 5 demo members to 10 starting credits, clear all user bookings, transactions, ratings, and custom offers, and reload the original skill marketplace."
        confirmLabel="Yes, Reset Data"
        onConfirm={() => {
          resetDemoData();
          setResetDialogOpen(false);
        }}
        onCancel={() => setResetDialogOpen(false)}
      />

      <Toast />
    </div>
  );
}
