import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutDashboard,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type {
  Assignment,
  FeeRecord,
  StudentAttendance,
  StudentResult,
  TimetableSlot,
  UserAccount,
} from '../types';

type StudentTab =
  | 'overview'
  | 'attendance'
  | 'results'
  | 'timetable'
  | 'assignments'
  | 'fees';

interface StudentDashboardData {
  attendance: StudentAttendance[];
  results: StudentResult[];
  timetable: TimetableSlot[];
  assignments: Assignment[];
  fees: FeeRecord[];
}

interface StudentPortalProps {
  user: UserAccount;
}

const DAYS: Array<TimetableSlot['day']> = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
];

export const StudentPortal: React.FC<StudentPortalProps> = ({ user }) => {
  const [tab, setTab] = useState<StudentTab>('overview');
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [submissionNotes, setSubmissionNotes] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<StudentDashboardData>('/api/student/dashboard');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load student portal.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [user.email]);

  async function handleSubmitAssignment(assignmentId: string) {
    const note = (submissionNotes[assignmentId] || '').trim();
    if (note.length < 4) {
      setFeedbackBanner('Please enter a short submission summary (at least 4 characters).');
      return;
    }
    setSubmittingId(assignmentId);
    setFeedbackBanner(null);
    try {
      await apiRequest(`/api/student/assignments/${assignmentId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ note }),
      });
      setSubmissionNotes((prev) => ({ ...prev, [assignmentId]: '' }));
      setFeedbackBanner('Assignment submission saved.');
      await loadDashboard();
    } catch (err) {
      setFeedbackBanner(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleSampleFeePayment(feeId: string) {
    setPayingId(feeId);
    setFeedbackBanner(null);
    try {
      await apiRequest(`/api/student/fees/${feeId}/pay`, { method: 'POST' });
      setFeedbackBanner('Sample fee receipt recorded in portal ledger.');
      await loadDashboard();
    } catch (err) {
      setFeedbackBanner(err instanceof Error ? err.message : 'Payment update failed.');
    } finally {
      setPayingId(null);
    }
  }

  const totalAttended = data?.attendance.reduce((s, a) => s + a.attendedClasses, 0) ?? 0;
  const totalHeld = data?.attendance.reduce((s, a) => s + a.totalClasses, 0) ?? 0;
  const overallAttendancePct =
    totalHeld > 0 ? Math.round((totalAttended / totalHeld) * 1000) / 10 : 0;

  const totalCredits = data?.results.reduce((s, r) => s + r.credits, 0) ?? 0;
  const weightedPoints =
    data?.results.reduce((s, r) => s + r.credits * r.gradePoints, 0) ?? 0;
  const sgpa = totalCredits > 0 ? (weightedPoints / totalCredits).toFixed(2) : '—';

  const pendingAssignments =
    data?.assignments.filter(
      (a) =>
        !a.submissions.some(
          (s) => s.studentEmail.toLowerCase() === user.email.toLowerCase()
        )
    ).length ?? 0;

  const pendingFees =
    data?.fees
      .filter((f) => f.status !== 'Paid')
      .reduce((s, f) => s + (f.amountInr - f.paidAmountInr), 0) ?? 0;

  const navItems: Array<{ id: StudentTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'attendance', label: 'Attendance', icon: <CheckCircle2 className="h-4 w-4" /> },
    { id: 'results', label: 'Results', icon: <GraduationCap className="h-4 w-4" /> },
    { id: 'timetable', label: 'Timetable', icon: <Calendar className="h-4 w-4" /> },
    { id: 'assignments', label: 'Assignments', icon: <FileText className="h-4 w-4" /> },
    { id: 'fees', label: 'Fees & Receipts', icon: <CreditCard className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Student Portal / {user.department} · Semester {user.semester ?? 5} ·{' '}
            {user.rollNumber || user.email}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0B1F3A]">
            Welcome, {user.name}
          </h1>
        </div>
        <div className="text-right text-xs text-slate-500">
          <span className="font-semibold text-[#B45309]">Sample Academic Records</span>
          <span className="mx-2 text-slate-300">/</span>
          <span>Demonstrative student ledger</span>
        </div>
      </div>

      {feedbackBanner && (
        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-950">
          {feedbackBanner}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="flex flex-row gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 lg:flex-col">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="mt-4 hidden rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 lg:block">
            <p className="font-semibold text-[#0B1F3A]">Academic Profile</p>
            <dl className="mt-3 space-y-2">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Roll No</dt>
                <dd className="font-mono font-medium text-slate-900">
                  {user.rollNumber || 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Branch</dt>
                <dd className="font-medium text-slate-900 text-right">{user.department}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Section</dt>
                <dd className="font-medium text-slate-900">{user.section || 'A'}</dd>
              </div>
            </dl>
          </div>
        </aside>

        <main className="lg:col-span-9 space-y-6">
          {loading ? (
            <div className="space-y-4">
              <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
              <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
              {error}
            </div>
          ) : (
            <>
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">
                        Overall Attendance (Sample)
                      </p>
                      <p className="mt-2 font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                        {overallAttendancePct}%
                      </p>
                      <p className="mt-1 text-xs text-slate-500 tabular-nums">
                        {totalAttended} / {totalHeld} classes attended
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">
                        Semester IV SGPA (Sample)
                      </p>
                      <p className="mt-2 font-mono text-2xl font-bold text-[#1E40AF] tabular-nums">
                        {sgpa}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 tabular-nums">
                        {totalCredits} credits recorded
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">
                        Pending Assignments
                      </p>
                      <p className="mt-2 font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                        {pendingAssignments}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Active Semester V tasks
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                      <p className="text-xs font-medium text-slate-500">
                        Pending Sample Dues
                      </p>
                      <p className="mt-2 font-mono text-2xl font-bold text-[#B45309] tabular-nums">
                        ₹{pendingFees.toLocaleString('en-IN')}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Illustrative sample ledger
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div>
                        <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                          Course Attendance Snapshot
                        </h2>
                        <p className="text-xs text-slate-500">
                          Sample course attendance data · Threshold check: 75%
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('attendance')}
                        className="text-xs font-semibold text-[#1E40AF] hover:underline whitespace-nowrap shrink-0"
                      >
                        Full Attendance View
                      </button>
                    </div>

                    <div className="mt-4 divide-y divide-slate-100">
                      {data?.attendance.map((row) => {
                        const pct = Math.round(
                          (row.attendedClasses / row.totalClasses) * 100
                        );
                        return (
                          <div
                            key={row.id}
                            className="flex flex-wrap items-center justify-between gap-4 py-3 text-sm"
                          >
                            <div>
                              <p className="font-medium text-slate-900">
                                {row.courseCode} · {row.courseName}
                              </p>
                              <p className="text-xs text-slate-500">
                                Updated by {row.updatedBy}
                              </p>
                            </div>
                            <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                              <span className="text-slate-600">
                                {row.attendedClasses}/{row.totalClasses}
                              </span>
                              <span
                                className={`font-semibold ${
                                  pct >= 75 ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {pct}% ({pct >= 75 ? 'On Track' : 'Below 75%'})
                              </span>
                            </div>
                          </div>
                        );
                      })}
                      {data?.attendance.length === 0 && (
                        <p className="py-6 text-sm text-slate-500">
                          No attendance records found for {user.email}. Faculty can log
                          records from the Faculty Portal.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'attendance' && (
                <div className="rounded-xl border border-slate-200 bg-white">
                  <div className="border-b border-slate-200 px-6 py-4">
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Course-Wise Attendance Ledger (Sample)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Updated live when faculty save attendance records
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-6 py-3">Code</th>
                          <th className="px-6 py-3">Course Name</th>
                          <th className="px-6 py-3 text-right">Attended</th>
                          <th className="px-6 py-3 text-right">Held</th>
                          <th className="px-6 py-3 text-right">Percentage</th>
                          <th className="px-6 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data?.attendance.map((a) => {
                          const pct = Math.round(
                            (a.attendedClasses / a.totalClasses) * 1000
                          ) / 10;
                          return (
                            <tr key={a.id} className="hover:bg-slate-50/70">
                              <td className="px-6 py-3.5 font-mono text-xs font-semibold text-[#0B1F3A]">
                                {a.courseCode}
                              </td>
                              <td className="px-6 py-3.5 text-slate-800">{a.courseName}</td>
                              <td className="px-6 py-3.5 text-right font-mono tabular-nums">
                                {a.attendedClasses}
                              </td>
                              <td className="px-6 py-3.5 text-right font-mono tabular-nums">
                                {a.totalClasses}
                              </td>
                              <td className="px-6 py-3.5 text-right font-mono font-semibold tabular-nums">
                                {pct}%
                              </td>
                              <td className="px-6 py-3.5 text-xs font-semibold">
                                <span
                                  className={
                                    pct >= 75 ? 'text-emerald-700' : 'text-amber-700'
                                  }
                                >
                                  {pct >= 75 ? 'Eligible' : 'Attention Required'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {data?.attendance.length === 0 && (
                      <div className="p-8 text-center text-sm text-slate-500">
                        No attendance logs posted for this account yet.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tab === 'results' && (
                <div className="rounded-xl border border-slate-200 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
                    <div>
                      <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                        Examination Marks & Grade Sheet (Sample)
                      </h2>
                      <p className="text-xs text-slate-500">
                        Internal (30) + External (70) evaluation scale
                      </p>
                    </div>
                    <div className="text-right font-mono text-sm font-semibold text-[#1E40AF] tabular-nums">
                      Computed SGPA: {sgpa}
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-6 py-3">Sem</th>
                          <th className="px-6 py-3">Course</th>
                          <th className="px-6 py-3 text-right">Credits</th>
                          <th className="px-6 py-3 text-right">Internal</th>
                          <th className="px-6 py-3 text-right">External</th>
                          <th className="px-6 py-3 text-right">Total</th>
                          <th className="px-6 py-3 text-right">Grade</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data?.results.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3.5 font-mono text-xs tabular-nums">
                              Sem {r.semester}
                            </td>
                            <td className="px-6 py-3.5">
                              <p className="font-medium text-slate-900">{r.courseName}</p>
                              <p className="font-mono text-xs text-slate-500">
                                {r.courseCode}
                              </p>
                            </td>
                            <td className="px-6 py-3.5 text-right font-mono tabular-nums">
                              {r.credits}
                            </td>
                            <td className="px-6 py-3.5 text-right font-mono tabular-nums">
                              {r.internalMarks}
                            </td>
                            <td className="px-6 py-3.5 text-right font-mono tabular-nums">
                              {r.externalMarks}
                            </td>
                            <td className="px-6 py-3.5 text-right font-mono font-semibold tabular-nums">
                              {r.totalMarks}
                            </td>
                            <td className="px-6 py-3.5 text-right font-mono font-bold text-[#1E40AF]">
                              {r.grade} ({r.gradePoints})
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {data?.results.length === 0 && (
                      <div className="p-8 text-center text-sm text-slate-500">
                        No examination results published for this student profile yet.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tab === 'timetable' && (
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Weekly Academic Timetable (Sample)
                    </h2>
                    <p className="text-xs text-slate-500">
                      {user.department} · Semester {user.semester ?? 5} · Section{' '}
                      {user.section ?? 'A'}
                    </p>
                  </div>

                  <div className="mt-5 space-y-5">
                    {DAYS.map((day) => {
                      const slots =
                        data?.timetable.filter((t) => t.day === day) ?? [];
                      return (
                        <div key={day} className="border-b border-slate-100 pb-4 last:border-b-0">
                          <h3 className="text-xs font-semibold tracking-wide text-[#1E40AF]">
                            {day}
                          </h3>
                          {slots.length === 0 ? (
                            <p className="mt-2 text-xs text-slate-400">
                              No scheduled sample sessions listed for {day}.
                            </p>
                          ) : (
                            <div className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-2">
                              {slots.map((slot) => (
                                <div
                                  key={slot.id}
                                  className="flex items-start justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
                                >
                                  <div>
                                    <p className="font-mono text-xs font-semibold text-[#0B1F3A]">
                                      {slot.timeSlot}
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-slate-900">
                                      {slot.courseCode} · {slot.courseName}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-600">
                                      {slot.facultyName}
                                    </p>
                                  </div>
                                  <span className="font-mono text-xs font-medium text-slate-700">
                                    {slot.room}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'assignments' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-white px-6 py-4">
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Course Assignments & Submissions (Sample)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Submit coursework summaries directly to faculty for grading
                    </p>
                  </div>

                  {data?.assignments.map((asg) => {
                    const mySub = asg.submissions.find(
                      (s) => s.studentEmail.toLowerCase() === user.email.toLowerCase()
                    );
                    return (
                      <div
                        key={asg.id}
                        className="rounded-xl border border-slate-200 bg-white p-6"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-medium text-slate-500">
                              {asg.courseCode} · {asg.courseName} · Due {asg.dueDate}
                            </p>
                            <h3 className="mt-1 font-display text-base font-semibold text-[#0B1F3A]">
                              {asg.title}
                            </h3>
                          </div>
                          <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                            Max {asg.maxMarks} marks
                          </span>
                        </div>
                        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                          {asg.description}
                        </p>

                        {mySub ? (
                          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-emerald-700">
                                Status: {mySub.status}
                                {typeof mySub.score === 'number'
                                  ? ` · Score: ${mySub.score}/${asg.maxMarks}`
                                  : ''}
                              </span>
                              <span className="text-slate-500">
                                Submitted {new Date(mySub.submittedAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="mt-2 text-slate-700">{mySub.note}</p>
                            {mySub.feedback && (
                              <p className="mt-1.5 font-medium text-[#1E40AF]">
                                Faculty Feedback: {mySub.feedback}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                            <input
                              type="text"
                              value={submissionNotes[asg.id] || ''}
                              onChange={(e) =>
                                setSubmissionNotes((prev) => ({
                                  ...prev,
                                  [asg.id]: e.target.value,
                                }))
                              }
                              placeholder="Enter submission note, GitHub/report summary..."
                              className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-[#1E40AF] focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={submittingId === asg.id}
                              onClick={() => handleSubmitAssignment(asg.id)}
                              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              {submittingId === asg.id ? 'Submitting...' : 'Submit Work'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {tab === 'fees' && (
                <div className="rounded-xl border border-slate-200 bg-white">
                  <div className="border-b border-slate-200 px-6 py-4">
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Fee Ledger & Receipts (Illustrative Sample Data)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Sample fee items for portal workflow demonstration — verify official
                      fee notices with PVPSIT Accounts Section
                    </p>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {data?.fees.map((fee) => (
                      <div
                        key={fee.id}
                        className="flex flex-wrap items-center justify-between gap-4 px-6 py-5"
                      >
                        <div>
                          <p className="text-xs font-medium text-slate-500">
                            {fee.academicYear} · Due {fee.dueDate}
                          </p>
                          <h3 className="mt-0.5 text-sm font-semibold text-[#0B1F3A]">
                            {fee.semesterLabel}
                          </h3>
                          <p className="text-xs text-slate-600">{fee.category}</p>
                          {fee.receiptRef && (
                            <p className="mt-1 font-mono text-xs text-emerald-700">
                              Receipt Ref: {fee.receiptRef}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right font-mono tabular-nums">
                            <p className="text-base font-bold text-[#0B1F3A]">
                              ₹{fee.amountInr.toLocaleString('en-IN')}
                            </p>
                            <p
                              className={`text-xs font-semibold ${
                                fee.status === 'Paid'
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {fee.status}
                            </p>
                          </div>
                          {fee.status !== 'Paid' && (
                            <button
                              type="button"
                              disabled={payingId === fee.id}
                              onClick={() => handleSampleFeePayment(fee.id)}
                              className="rounded-lg bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B1F3A] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                            >
                              {payingId === fee.id ? 'Recording...' : 'Record Sample Payment'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    {data?.fees.length === 0 && (
                      <div className="p-8 text-center text-sm text-slate-500">
                        No sample fee records assigned to this account.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
