import React, { useEffect, useState } from 'react';
import {
  Building2,
  CalendarPlus,
  Database,
  MailCheck,
  Trash2,
  UserCog,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type {
  CampusEvent,
  ContactInquiry,
  Department,
  FacultyMember,
  NotificationItem,
  PlacementDrive,
  UserAccount,
} from '../types';

type AdminTab =
  | 'departments'
  | 'faculty'
  | 'events'
  | 'placements'
  | 'users'
  | 'inquiries';

interface AdminOverviewData {
  databaseMode: 'mongodb' | 'local-sample-store';
  users: UserAccount[];
  departments: Department[];
  faculty: FacultyMember[];
  events: CampusEvent[];
  placements: PlacementDrive[];
  notifications: NotificationItem[];
  inquiries: ContactInquiry[];
}

interface AdminPortalProps {
  onPublicDataChanged: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ onPublicDataChanged }) => {
  const [tab, setTab] = useState<AdminTab>('departments');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add Department state
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [deptHod, setDeptHod] = useState('');

  // Add Faculty state
  const [facName, setFacName] = useState('');
  const [facDesig, setFacDesig] = useState('Assistant Professor');
  const [facDept, setFacDept] = useState('CSE');
  const [facEmail, setFacEmail] = useState('');
  const [facSpec, setFacSpec] = useState('');
  const [facRoom, setFacRoom] = useState('Block A');

  // Add Event state
  const [evtTitle, setEvtTitle] = useState('');
  const [evtCategory, setEvtCategory] = useState<CampusEvent['category']>('Technical');
  const [evtDate, setEvtDate] = useState('2027-02-15');
  const [evtTime, setEvtTime] = useState('10:00 AM');
  const [evtVenue, setEvtVenue] = useState('PVPSIT Central Auditorium');
  const [evtDept, setEvtDept] = useState('CSE (AI & ML)');
  const [evtSummary, setEvtSummary] = useState('');

  // Add Placement state
  const [plcCompany, setPlcCompany] = useState('');
  const [plcRole, setPlcRole] = useState('');
  const [plcDate, setPlcDate] = useState('2027-02-10');
  const [plcBranches, setPlcBranches] = useState('CSE, CSM, IT');
  const [plcStatus, setPlcStatus] = useState<PlacementDrive['status']>('Upcoming');
  const [plcNote, setPlcNote] = useState('Sample placeholder record — verify with T&P Cell');

  // Add Notification state
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifRole, setNotifRole] = useState<NotificationItem['targetRole']>('all');

  async function loadOverview() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AdminOverviewData>('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  async function refreshAll(msg: string) {
    setBanner(msg);
    await loadOverview();
    onPublicDataChanged();
  }

  async function handleCreateDept(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/admin/departments', {
        method: 'POST',
        body: JSON.stringify({
          code: deptCode,
          name: deptName,
          shortDescription: deptDesc,
          hodName: deptHod || 'Department Office',
          intakeLabel: 'Verify official intake on pvpsiddhartha.ac.in',
          labs: ['Core Engineering Laboratory'],
          focusAreas: ['Undergraduate Curriculum'],
        }),
      });
      setDeptCode('');
      setDeptName('');
      setDeptDesc('');
      setDeptHod('');
      await refreshAll('Department added to database.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create department.');
    }
  }

  async function handleDelete(endpoint: string, label: string) {
    setError(null);
    try {
      await apiRequest(endpoint, { method: 'DELETE' });
      await refreshAll(`${label} deleted.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to delete ${label}.`);
    }
  }

  async function handleCreateFaculty(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/admin/faculty', {
        method: 'POST',
        body: JSON.stringify({
          name: facName,
          designation: facDesig,
          department: facDept,
          email: facEmail,
          specialization: facSpec,
          officeRoom: facRoom,
        }),
      });
      setFacName('');
      setFacEmail('');
      setFacSpec('');
      await refreshAll('Faculty profile created.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create faculty member.');
    }
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/admin/events', {
        method: 'POST',
        body: JSON.stringify({
          title: evtTitle,
          category: evtCategory,
          date: evtDate,
          time: evtTime,
          venue: evtVenue,
          department: evtDept,
          summary: evtSummary,
          registrationOpen: true,
        }),
      });
      setEvtTitle('');
      setEvtSummary('');
      await refreshAll('Campus event published.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish event.');
    }
  }

  async function handleCreatePlacement(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/admin/placements', {
        method: 'POST',
        body: JSON.stringify({
          company: plcCompany,
          role: plcRole,
          driveDate: plcDate,
          eligibleBranches: plcBranches
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          status: plcStatus,
          packageNote: plcNote,
        }),
      });
      setPlcCompany('');
      setPlcRole('');
      await refreshAll('Placement drive entry added.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add placement drive.');
    }
  }

  async function handleCreateNotification(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest('/api/admin/notifications', {
        method: 'POST',
        body: JSON.stringify({
          title: notifTitle,
          message: notifMessage,
          targetRole: notifRole,
          category: 'Campus',
        }),
      });
      setNotifTitle('');
      setNotifMessage('');
      await refreshAll('Notification published.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish notification.');
    }
  }

  async function handleMarkInquiry(id: string, status: 'New' | 'Reviewed') {
    setError(null);
    try {
      await apiRequest(`/api/admin/inquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await refreshAll('Inquiry status updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update inquiry.');
    }
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'departments', label: 'Departments', icon: <Building2 className="h-4 w-4" /> },
    { id: 'faculty', label: 'Faculty Directory', icon: <UserCog className="h-4 w-4" /> },
    { id: 'events', label: 'Events', icon: <CalendarPlus className="h-4 w-4" /> },
    { id: 'placements', label: 'Placements', icon: <Database className="h-4 w-4" /> },
    { id: 'users', label: 'Users & Notices', icon: <UserCog className="h-4 w-4" /> },
    { id: 'inquiries', label: 'Inquiries', icon: <MailCheck className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Admin Console / Database-Connected CRUD Management
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0B1F3A]">
            PVPSIT Institutional Control Panel
          </h1>
        </div>
        <div className="text-right text-xs">
          <p className="font-semibold text-[#0B1F3A]">
            Storage Engine:{' '}
            {data?.databaseMode === 'mongodb'
              ? 'MongoDB Cluster Connected'
              : 'Local Persistent Store (Set MONGODB_URI for Atlas)'}
          </p>
        </div>
      </div>

      {banner && (
        <div className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {banner}
        </div>
      )}
      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="flex flex-row gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 lg:flex-col">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  tab === t.id
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <main className="lg:col-span-9 space-y-6">
          {loading ? (
            <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ) : (
            <>
              {tab === 'departments' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateDept}
                    className="rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Add Department Record
                    </h2>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        placeholder="Code (e.g., AI)"
                        value={deptCode}
                        onChange={(e) => setDeptCode(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Department Name"
                        value={deptName}
                        onChange={(e) => setDeptName(e.target.value)}
                        className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        placeholder="Department Head / Office"
                        value={deptHod}
                        onChange={(e) => setDeptHod(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Concise curriculum & laboratory overview"
                        value={deptDesc}
                        onChange={(e) => setDeptDesc(e.target.value)}
                        className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="mt-4 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                    >
                      Create Department
                    </button>
                  </form>

                  <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                    {data?.departments.map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between gap-4 px-6 py-4"
                      >
                        <div>
                          <p className="font-mono text-xs font-semibold text-[#1E40AF]">
                            {d.code}
                          </p>
                          <p className="text-sm font-semibold text-[#0B1F3A]">{d.name}</p>
                          <p className="text-xs text-slate-600">{d.shortDescription}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(`/api/admin/departments/${d.id}`, 'Department')
                          }
                          className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                          aria-label={`Delete ${d.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'faculty' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateFaculty}
                    className="rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Add Faculty Directory Profile
                    </h2>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        placeholder="Faculty Name"
                        value={facName}
                        onChange={(e) => setFacName(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Designation"
                        value={facDesig}
                        onChange={(e) => setFacDesig(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Department"
                        value={facDept}
                        onChange={(e) => setFacDept(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="email"
                        required
                        placeholder="Email (@pvpsit.ac.in)"
                        value={facEmail}
                        onChange={(e) => setFacEmail(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Specialization"
                        value={facSpec}
                        onChange={(e) => setFacSpec(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Office Room"
                        value={facRoom}
                        onChange={(e) => setFacRoom(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="mt-4 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                    >
                      Add Faculty Member
                    </button>
                  </form>

                  <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                    {data?.faculty.map((f) => (
                      <div
                        key={f.id}
                        className="flex items-center justify-between gap-4 px-6 py-4"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#0B1F3A]">{f.name}</p>
                          <p className="text-xs text-slate-600">
                            {f.designation} · {f.department} · {f.email}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(`/api/admin/faculty/${f.id}`, 'Faculty entry')
                          }
                          className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                          aria-label={`Delete ${f.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'events' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateEvent}
                    className="rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Create Campus Event
                    </h2>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        placeholder="Event Title"
                        value={evtTitle}
                        onChange={(e) => setEvtTitle(e.target.value)}
                        className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <select
                        value={evtCategory}
                        onChange={(e) =>
                          setEvtCategory(e.target.value as CampusEvent['category'])
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="Technical">Technical</option>
                        <option value="Academic">Academic</option>
                        <option value="Cultural">Cultural</option>
                        <option value="Placement">Placement</option>
                        <option value="Sports">Sports</option>
                      </select>
                      <input
                        type="date"
                        required
                        value={evtDate}
                        onChange={(e) => setEvtDate(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Time"
                        value={evtTime}
                        onChange={(e) => setEvtTime(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Venue"
                        value={evtVenue}
                        onChange={(e) => setEvtVenue(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Organizing Department"
                        value={evtDept}
                        onChange={(e) => setEvtDept(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Event summary"
                        value={evtSummary}
                        onChange={(e) => setEvtSummary(e.target.value)}
                        className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="mt-4 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                    >
                      Publish Event
                    </button>
                  </form>

                  <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                    {data?.events.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-4 px-6 py-4"
                      >
                        <div>
                          <p className="text-xs text-slate-500">
                            {ev.category} · {ev.date} · {ev.venue}
                          </p>
                          <p className="text-sm font-semibold text-[#0B1F3A]">{ev.title}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(`/api/admin/events/${ev.id}`, 'Event')}
                          className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'placements' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreatePlacement}
                    className="rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Add Placement Drive Notice
                    </h2>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        placeholder="Organization Name"
                        value={plcCompany}
                        onChange={(e) => setPlcCompany(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Role Title"
                        value={plcRole}
                        onChange={(e) => setPlcRole(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="date"
                        required
                        value={plcDate}
                        onChange={(e) => setPlcDate(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Eligible Branches (comma separated)"
                        value={plcBranches}
                        onChange={(e) => setPlcBranches(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <select
                        value={plcStatus}
                        onChange={(e) =>
                          setPlcStatus(e.target.value as PlacementDrive['status'])
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="Upcoming">Upcoming</option>
                        <option value="Ongoing">Ongoing</option>
                        <option value="Sample Archive">Sample Archive</option>
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="Compensation / T&P note"
                        value={plcNote}
                        onChange={(e) => setPlcNote(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="mt-4 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                    >
                      Save Placement Drive
                    </button>
                  </form>

                  <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                    {data?.placements.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-4 px-6 py-4"
                      >
                        <div>
                          <p className="text-xs text-slate-500">
                            {p.status} · {p.driveDate} · {p.eligibleBranches.join(', ')}
                          </p>
                          <p className="text-sm font-semibold text-[#0B1F3A]">
                            {p.company} — {p.role}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(`/api/admin/placements/${p.id}`, 'Placement drive')
                          }
                          className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'users' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateNotification}
                    className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
                  >
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Broadcast Portal Notification
                    </h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        placeholder="Notification Title"
                        value={notifTitle}
                        onChange={(e) => setNotifTitle(e.target.value)}
                        className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <select
                        value={notifRole}
                        onChange={(e) =>
                          setNotifRole(e.target.value as NotificationItem['targetRole'])
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="all">All Portals & Public</option>
                        <option value="student">Students Only</option>
                        <option value="faculty">Faculty Only</option>
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      required
                      placeholder="Notification message..."
                      value={notifMessage}
                      onChange={(e) => setNotifMessage(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                    >
                      Send Notification
                    </button>
                  </form>

                  <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                    <div className="px-6 py-3 bg-slate-50 text-xs font-semibold text-slate-600">
                      Registered Portal Users ({data?.users.length ?? 0})
                    </div>
                    {data?.users.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-4 px-6 py-4"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#0B1F3A]">
                            {u.name}{' '}
                            <span className="font-mono text-xs font-normal text-slate-500">
                              ({u.email})
                            </span>
                          </p>
                          <p className="text-xs text-slate-500 capitalize">
                            {u.role} · {u.department}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(`/api/admin/users/${u.id}`, 'User')}
                          className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'inquiries' && (
                <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                  <div className="px-6 py-4 bg-slate-50">
                    <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
                      Contact & Admissions Inquiries
                    </h2>
                  </div>
                  {data?.inquiries.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">
                      No contact inquiries submitted yet.
                    </div>
                  ) : (
                    data?.inquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="flex flex-wrap items-start justify-between gap-4 px-6 py-4"
                      >
                        <div>
                          <p className="text-xs text-slate-500">
                            {inq.topic} · {inq.email} · {inq.phone}
                          </p>
                          <p className="mt-1 text-sm font-semibold text-[#0B1F3A]">
                            {inq.name}
                          </p>
                          <p className="mt-1 text-sm text-slate-600">{inq.message}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleMarkInquiry(
                              inq.id,
                              inq.status === 'New' ? 'Reviewed' : 'New'
                            )
                          }
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                            inq.status === 'Reviewed'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {inq.status}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
