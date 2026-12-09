import React, { useEffect, useState } from 'react';
import {
  Bell,
  Bot,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { AdminPortal } from './components/AdminPortal';
import { AssistantDrawer } from './components/AssistantDrawer';
import { AuthView } from './components/AuthView';
import { FacultyPortal } from './components/FacultyPortal';
import {
  PublicPages,
  type InstitutionInfo,
  type PublicPageId,
} from './components/PublicPages';
import { StudentPortal } from './components/StudentPortal';
import { apiRequest, setAuthToken } from './lib/api';
import type {
  CampusEvent,
  Department,
  FacultyMember,
  NotificationItem,
  PlacementDrive,
  UserAccount,
  UserRole,
} from './types';

interface OverviewResponse {
  institution: InstitutionInfo;
  departments: Department[];
  faculty: FacultyMember[];
  events: CampusEvent[];
  placements: PlacementDrive[];
}

interface SearchResults {
  departments: Department[];
  faculty: FacultyMember[];
  events: CampusEvent[];
  placements: PlacementDrive[];
}

const DEFAULT_INSTITUTION: InstitutionInfo = {
  name: 'Prasad V. Potluri Siddhartha Institute of Technology',
  shortName: 'PVPSIT',
  established: 1998,
  location: 'Kanuru, Vijayawada – 520007, Andhra Pradesh, India',
  sponsor: 'Siddhartha Academy of General & Technical Education (SAGTE)',
  affiliation: 'Jawaharlal Nehru Technological University Kakinada (JNTUK)',
  approval: 'All India Council for Technical Education (AICTE), New Delhi',
  officialWebsite: 'https://www.pvpsiddhartha.ac.in',
  notice:
    'Institutional identity details above reflect public PVPSIT governance records. All academic dashboards, marks, attendance logs, fee schedules, and placement drives shown in this preview are clearly labeled sample demonstration records.',
};

export default function App() {
  const [view, setView] = useState<'public' | 'auth' | 'portal'>('public');
  const [publicPage, setPublicPage] = useState<PublicPageId>('home');
  const [authDefaultRole, setAuthDefaultRole] = useState<UserRole>('student');
  const [user, setUser] = useState<UserAccount | null>(null);

  const [overview, setOverview] = useState<OverviewResponse>({
    institution: DEFAULT_INSTITUTION,
    departments: [],
    faculty: [],
    events: [],
    placements: [],
  });
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'academics' | 'campus' | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);

  async function loadPublicOverview() {
    try {
      const data = await apiRequest<OverviewResponse>('/api/public/overview');
      setOverview(data);
    } catch {
      // Keep default institutional shell
    }
  }

  async function loadNotifications() {
    try {
      const data = await apiRequest<{ notifications: NotificationItem[] }>(
        '/api/notifications'
      );
      setNotifications(data.notifications);
    } catch {
      // Non-fatal
    }
  }

  useEffect(() => {
    loadPublicOverview();
    loadNotifications();
    apiRequest<{ user: UserAccount }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => {
        // Not signed in
      });
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      apiRequest<SearchResults>(
        `/api/public/search?q=${encodeURIComponent(trimmed)}`
      )
        .then(setSearchResults)
        .catch(() => setSearchResults(null));
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  function navigatePublic(pageId: PublicPageId) {
    setPublicPage(pageId);
    setView('public');
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openPortalOrAuth(preferredRole?: UserRole) {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    if (user && (!preferredRole || user.role === preferredRole)) {
      setView('portal');
      return;
    }
    if (preferredRole) setAuthDefaultRole(preferredRole);
    setView('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleLogout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network failure on logout
    }
    setAuthToken(null);
    setUser(null);
    setView('public');
    setPublicPage('home');
    loadNotifications();
  }

  async function handleMarkRead(id: string) {
    if (!user) return;
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'POST' });
      await loadNotifications();
    } catch {
      // Ignore
    }
  }

  const unreadCount = user
    ? notifications.filter((n) => !n.readBy.includes(user.email.toLowerCase())).length
    : notifications.length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar Contract: 1-row, 3-zone header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigatePublic('home')}
            className="font-display text-lg font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0"
          >
            PVPSIT Connection
          </button>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Primary navigation"
          >
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((prev) =>
                    prev === 'academics' ? null : 'academics'
                  )
                }
                className="inline-flex items-center gap-1 hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0"
              >
                Academics
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {openDropdown === 'academics' && (
                <div className="absolute left-0 top-full mt-3 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                  {(
                    [
                      ['about', 'About PVPSIT'],
                      ['academics', 'Academic Structure'],
                      ['departments', 'Departments'],
                      ['faculty', 'Faculty Directory'],
                    ] as Array<[PublicPageId, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => navigatePublic(id)}
                      className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#0B1F3A]"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigatePublic('departments')}
              className={`hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 ${
                view === 'public' && publicPage === 'departments'
                  ? 'text-[#1E40AF] font-semibold'
                  : ''
              }`}
            >
              Departments
            </button>

            <button
              type="button"
              onClick={() => navigatePublic('admissions')}
              className={`hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 ${
                view === 'public' && publicPage === 'admissions'
                  ? 'text-[#1E40AF] font-semibold'
                  : ''
              }`}
            >
              Admissions
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((prev) => (prev === 'campus' ? null : 'campus'))
                }
                className="inline-flex items-center gap-1 hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0"
              >
                Campus
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {openDropdown === 'campus' && (
                <div className="absolute left-0 top-full mt-3 w-52 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                  {(
                    [
                      ['placements', 'Placements'],
                      ['campus-life', 'Campus Life'],
                      ['events', 'Events & Symposia'],
                    ] as Array<[PublicPageId, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => navigatePublic(id)}
                      className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-[#0B1F3A]"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigatePublic('contact')}
              className={`hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 ${
                view === 'public' && publicPage === 'contact'
                  ? 'text-[#1E40AF] font-semibold'
                  : ''
              }`}
            >
              Contact
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                user
                  ? setView(view === 'portal' ? 'public' : 'portal')
                  : openPortalOrAuth('student')
              }
              className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
            >
              {user
                ? view === 'portal'
                  ? 'Public Site'
                  : `Open ${user.role.charAt(0).toUpperCase() + user.role.slice(1)} Portal`
                : 'Portal Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="grid grid-cols-2 gap-2 text-sm">
              {(
                [
                  ['home', 'Home'],
                  ['about', 'About'],
                  ['academics', 'Academics'],
                  ['departments', 'Departments'],
                  ['admissions', 'Admissions'],
                  ['placements', 'Placements'],
                  ['faculty', 'Faculty'],
                  ['campus-life', 'Campus Life'],
                  ['events', 'Events'],
                  ['contact', 'Contact'],
                ] as Array<[PublicPageId, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigatePublic(id)}
                  className="rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Contextual Utility Bar below Top Bar (Search, Notices, Assistant, Session) */}
      <div className="border-b border-slate-200 bg-[#F1F5F9]">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6">
          <div className="flex flex-wrap items-center gap-4 text-slate-600">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-1.5 font-medium hover:text-[#0B1F3A] whitespace-nowrap"
            >
              <Search className="h-3.5 w-3.5 text-[#1E40AF]" />
              Search Campus
            </button>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              className="inline-flex items-center gap-1.5 font-medium hover:text-[#0B1F3A] whitespace-nowrap"
            >
              <Bell className="h-3.5 w-3.5 text-[#1E40AF]" />
              Notices ({unreadCount})
            </button>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              className="inline-flex items-center gap-1.5 font-semibold text-[#1E40AF] hover:underline whitespace-nowrap"
            >
              <Bot className="h-3.5 w-3.5" />
              PVPSIT Assistant
            </button>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <span className="text-slate-600">
                  Signed in as{' '}
                  <span className="font-semibold text-[#0B1F3A]">{user.email}</span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-red-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => openPortalOrAuth('student')}
                  className="font-medium text-slate-600 hover:text-[#0B1F3A]"
                >
                  Student
                </button>
                <span className="text-slate-300">·</span>
                <button
                  type="button"
                  onClick={() => openPortalOrAuth('faculty')}
                  className="font-medium text-slate-600 hover:text-[#0B1F3A]"
                >
                  Faculty
                </button>
                <span className="text-slate-300">·</span>
                <button
                  type="button"
                  onClick={() => openPortalOrAuth('admin')}
                  className="font-medium text-slate-600 hover:text-[#0B1F3A]"
                >
                  Admin
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1">
        {view === 'auth' && (
          <AuthView
            departments={overview.departments}
            initialRole={authDefaultRole}
            onAuthenticated={(authedUser) => {
              setUser(authedUser);
              setView('portal');
              loadNotifications();
            }}
            onBackHome={() => navigatePublic('home')}
          />
        )}

        {view === 'portal' && user && (
          <>
            {user.role === 'student' && <StudentPortal user={user} />}
            {user.role === 'faculty' && <FacultyPortal user={user} />}
            {user.role === 'admin' && (
              <AdminPortal onPublicDataChanged={loadPublicOverview} />
            )}
          </>
        )}

        {view === 'public' && (
          <PublicPages
            page={publicPage}
            institution={overview.institution}
            departments={overview.departments}
            faculty={overview.faculty}
            events={overview.events}
            placements={overview.placements}
            onNavigate={navigatePublic}
            onOpenPortalAuth={openPortalOrAuth}
            onOpenAssistant={() => setAssistantOpen(true)}
          />
        )}
      </div>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-slate-200 bg-[#0B1F3A] text-slate-300">
        <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <p className="font-display text-lg font-bold text-white">
                PVPSIT College Connection
              </p>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-400">
                Prasad V. Potluri Siddhartha Institute of Technology, Kanuru, Vijayawada
                – 520007, Andhra Pradesh. Sponsored by SAGTE, affiliated to JNTUK,
                approved by AICTE.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Institutional Pages</p>
              <div className="mt-3 grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                {(
                  [
                    ['about', 'About'],
                    ['academics', 'Academics'],
                    ['departments', 'Departments'],
                    ['admissions', 'Admissions'],
                    ['placements', 'Placements'],
                    ['faculty', 'Faculty'],
                    ['campus-life', 'Campus Life'],
                    ['events', 'Events'],
                    ['contact', 'Contact'],
                  ] as Array<[PublicPageId, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => navigatePublic(id)}
                    className="text-left hover:text-[#FDE68A]"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Role Portals</p>
              <div className="mt-3 flex flex-col gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => openPortalOrAuth('student')}
                  className="text-left hover:text-[#FDE68A]"
                >
                  Student Portal
                </button>
                <button
                  type="button"
                  onClick={() => openPortalOrAuth('faculty')}
                  className="text-left hover:text-[#FDE68A]"
                >
                  Faculty Portal
                </button>
                <button
                  type="button"
                  onClick={() => openPortalOrAuth('admin')}
                  className="text-left hover:text-[#FDE68A]"
                >
                  Admin Console
                </button>
              </div>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400">
            <span>PVPSIT College Connection · Kanuru, Vijayawada</span>
            <span>Sample portal records are clearly labeled for demonstration</span>
          </div>
        </div>
      </footer>

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#071327]/50 p-4 pt-20 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Global Campus Search"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
              <Search className="h-4 w-4 text-[#1E40AF]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search departments, faculty, events, or placement notices..."
                className="flex-1 text-sm text-slate-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-5 space-y-4 text-sm">
              {!searchQuery.trim() && (
                <p className="text-xs text-slate-500">
                  Type a keyword such as "AI", "CSM", "VLSI", or "Symposium" to search
                  across PVPSIT records.
                </p>
              )}
              {searchResults && (
                <>
                  {searchResults.departments.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500">Departments</p>
                      <div className="mt-2 space-y-1.5">
                        {searchResults.departments.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              navigatePublic('departments');
                            }}
                            className="block w-full rounded-lg border border-slate-200 px-3.5 py-2 text-left hover:border-[#1E40AF]"
                          >
                            <span className="font-mono text-xs font-semibold text-[#1E40AF]">
                              {d.code}
                            </span>{' '}
                            · {d.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.faculty.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500">Faculty</p>
                      <div className="mt-2 space-y-1.5">
                        {searchResults.faculty.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              navigatePublic('faculty');
                            }}
                            className="block w-full rounded-lg border border-slate-200 px-3.5 py-2 text-left hover:border-[#1E40AF]"
                          >
                            {f.name} · {f.department}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.events.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500">Events</p>
                      <div className="mt-2 space-y-1.5">
                        {searchResults.events.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              navigatePublic('events');
                            }}
                            className="block w-full rounded-lg border border-slate-200 px-3.5 py-2 text-left hover:border-[#1E40AF]"
                          >
                            {ev.title} ({ev.date})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {searchResults.departments.length === 0 &&
                    searchResults.faculty.length === 0 &&
                    searchResults.events.length === 0 &&
                    searchResults.placements.length === 0 && (
                      <p className="text-xs text-slate-500">
                        No matching records found for "{searchQuery}".
                      </p>
                    )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Notifications Drawer */}
      {notificationsOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#071327]/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Campus Notifications"
        >
          <div className="flex h-full w-full max-w-md flex-col bg-white border-l border-slate-200 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                Campus Notices & Alerts
              </h2>
              <button
                type="button"
                onClick={() => setNotificationsOpen(false)}
                className="rounded p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-6 py-2">
              {notifications.map((n) => {
                const isRead = user
                  ? n.readBy.includes(user.email.toLowerCase())
                  : false;
                return (
                  <div key={n.id} className="py-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#1E40AF]">{n.category}</span>
                      <span>{new Date(n.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#0B1F3A]">{n.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {n.message}
                    </p>
                    {user && !isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        className="mt-2 text-xs font-semibold text-[#1E40AF] hover:underline"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                );
              })}
              {notifications.length === 0 && (
                <p className="py-8 text-center text-xs text-slate-500">
                  No notices available.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Gemini Campus Assistant Drawer */}
      <AssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
      />
    </div>
  );
}
