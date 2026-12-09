import React, { useEffect, useState } from 'react';
import {
  BellPlus,
  CheckSquare,
  FilePlus2,
  GraduationCap,
  Users,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type {
  Assignment,
  StudentAttendance,
  StudentResult,
  TimetableSlot,
  UserAccount,
} from '../types';

type FacultyTab = 'attendance' | 'marks' | 'assignments' | 'notices';

interface FacultyDashboardData {
  students: UserAccount[];
  attendance: StudentAttendance[];
  results: StudentResult[];
  assignments: Assignment[];
  timetable: TimetableSlot[];
}

interface FacultyPortalProps {
  user: UserAccount;
}

export const FacultyPortal: React.FC<FacultyPortalProps> = ({ user }) => {
  const [tab, setTab] = useState<FacultyTab>('attendance');
  const [data, setData] = useState<FacultyDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Attendance form state
  const [attStudentEmail, setAttStudentEmail] = useState('23501a4239@pvpsit.ac.in');
  const [attCourseCode, setAttCourseCode] = useState('CSM501');
  const [attCourseName, setAttCourseName] = useState('Machine Learning & Pattern Recognition');
  const [attAttended, setAttAttended] = useState(40);
  const [attTotal, setAttTotal] = useState(45);

  // Marks form state
  const [resStudentEmail, setResStudentEmail] = useState('23501a4239@pvpsit.ac.in');
  const [resSemester, setResSemester] = useState(5);
  const [resCourseCode, setResCourseCode] = useState('CSM501');
  const [resCourseName, setResCourseName] = useState('Machine Learning & Pattern Recognition');
  const [resCredits, setResCredits] = useState(4);
  const [resInternal, setResInternal] = useState(27);
  const [resExternal, setResExternal] = useState(61);

  // Assignment create form state
  const [asgTitle, setAsgTitle] = useState('');
  const [asgCourseCode, setAsgCourseCode] = useState('CSM502');
  const [asgCourseName, setAsgCourseName] = useState('Deep Neural Networks');
  const [asgDueDate, setAsgDueDate] = useState('2027-01-10');
  const [asgMaxMarks, setAsgMaxMarks] = useState(25);
  const [asgDesc, setAsgDesc] = useState('');

  // Grading inline inputs
  const [gradeInputs, setGradeInputs] = useState<Record<string, { score: string; feedback: string }>>({});

  // Broadcast notice state
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');

  async function loadDashboard() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<FacultyDashboardData>('/api/faculty/dashboard');
      setData(res);
      if (res.students.length > 0 && !attStudentEmail) {
        setAttStudentEmail(res.students[0].email);
        setResStudentEmail(res.students[0].email);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load faculty portal.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [user.email]);

  async function handleSaveAttendance(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    setError(null);
    const student = data?.students.find(
      (s) => s.email.toLowerCase() === attStudentEmail.toLowerCase()
    );
    const existing = data?.attendance.find(
      (a) =>
        a.studentEmail.toLowerCase() === attStudentEmail.toLowerCase() &&
        a.courseCode.toUpperCase() === attCourseCode.trim().toUpperCase()
    );
    try {
      await apiRequest('/api/faculty/attendance', {
        method: 'POST',
        body: JSON.stringify({
          id: existing?.id,
          studentEmail: attStudentEmail,
          rollNumber: student?.rollNumber || attStudentEmail.split('@')[0].toUpperCase(),
          courseCode: attCourseCode,
          courseName: attCourseName,
          totalClasses: Number(attTotal),
          attendedClasses: Number(attAttended),
        }),
      });
      setBanner(`Attendance saved for ${attCourseCode.toUpperCase()}.`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save attendance.');
    }
  }

  async function handleSaveResult(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    setError(null);
    const student = data?.students.find(
      (s) => s.email.toLowerCase() === resStudentEmail.toLowerCase()
    );
    const existing = data?.results.find(
      (r) =>
        r.studentEmail.toLowerCase() === resStudentEmail.toLowerCase() &&
        r.courseCode.toUpperCase() === resCourseCode.trim().toUpperCase()
    );
    try {
      await apiRequest('/api/faculty/results', {
        method: 'POST',
        body: JSON.stringify({
          id: existing?.id,
          studentEmail: resStudentEmail,
          rollNumber: student?.rollNumber || resStudentEmail.split('@')[0].toUpperCase(),
          semester: Number(resSemester),
          courseCode: resCourseCode,
          courseName: resCourseName,
          credits: Number(resCredits),
          internalMarks: Number(resInternal),
          externalMarks: Number(resExternal),
        }),
      });
      setBanner(`Marks recorded for ${resCourseCode.toUpperCase()}.`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record marks.');
    }
  }

  async function handleCreateAssignment(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    setError(null);
    try {
      await apiRequest('/api/faculty/assignments', {
        method: 'POST',
        body: JSON.stringify({
          title: asgTitle,
          courseCode: asgCourseCode,
          courseName: asgCourseName,
          department: user.department || 'CSE (AI & ML)',
          semester: 5,
          dueDate: asgDueDate,
          description: asgDesc,
          maxMarks: Number(asgMaxMarks),
        }),
      });
      setAsgTitle('');
      setAsgDesc('');
      setBanner('New assignment published to Student Portal.');
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create assignment.');
    }
  }

  async function handleGradeSubmission(assignmentId: string, studentEmail: string) {
    const key = `${assignmentId}::${studentEmail}`;
    const entry = gradeInputs[key];
    if (!entry || entry.score === '') return;
    setBanner(null);
    setError(null);
    try {
      await apiRequest(`/api/faculty/assignments/${assignmentId}/grade`, {
        method: 'PATCH',
        body: JSON.stringify({
          studentEmail,
          score: Number(entry.score),
          feedback: entry.feedback,
        }),
      });
      setBanner(`Graded submission for ${studentEmail}.`);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to grade submission.');
    }
  }

  async function handleSendNotice(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);
    setError(null);
    try {
      await apiRequest('/api/admin/notifications', {
        method: 'POST',
        body: JSON.stringify({
          title: noticeTitle,
          message: noticeMessage,
          targetRole: 'student',
          category: 'Academic',
        }),
      });
      setNoticeTitle('');
      setNoticeMessage('');
      setBanner('Academic notice broadcast to students.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish notice.');
    }
  }

  const tabs: Array<{ id: FacultyTab; label: string; icon: React.ReactNode }> = [
    { id: 'attendance', label: 'Attendance Roster', icon: <CheckSquare className="h-4 w-4" /> },
    { id: 'marks', label: 'Marks & Grades', icon: <GraduationCap className="h-4 w-4" /> },
    { id: 'assignments', label: 'Assignments', icon: <FilePlus2 className="h-4 w-4" /> },
    { id: 'notices', label: 'Broadcast Notice', icon: <BellPlus className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Faculty Portal / {user.department} · {user.employeeId || user.email}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0B1F3A]">
            {user.name}
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Users className="h-4 w-4 text-[#1E40AF]" />
          <span className="tabular-nums">
            {data?.students.length ?? 0} registered student accounts
          </span>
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
              {tab === 'attendance' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveAttendance}
                    className="rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Update Student Attendance Record
                    </h2>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Student Email
                        </label>
                        <select
                          value={attStudentEmail}
                          onChange={(e) => setAttStudentEmail(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          {data?.students.map((s) => (
                            <option key={s.id} value={s.email}>
                              {s.rollNumber || s.name} ({s.email})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Course Code
                        </label>
                        <input
                          type="text"
                          required
                          value={attCourseCode}
                          onChange={(e) => setAttCourseCode(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Course Title
                        </label>
                        <input
                          type="text"
                          required
                          value={attCourseName}
                          onChange={(e) => setAttCourseName(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Attended Classes
                        </label>
                        <input
                          type="number"
                          min={0}
                          required
                          value={attAttended}
                          onChange={(e) => setAttAttended(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Total Classes Held
                        </label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={attTotal}
                          onChange={(e) => setAttTotal(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          type="submit"
                          className="w-full rounded-lg bg-[#0B1F3A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
                        >
                          Save Attendance
                        </button>
                      </div>
                    </div>
                  </form>

                  <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-6 py-3">Roll No</th>
                          <th className="px-6 py-3">Course</th>
                          <th className="px-6 py-3 text-right">Attended</th>
                          <th className="px-6 py-3 text-right">Total</th>
                          <th className="px-6 py-3 text-right">%</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data?.attendance.map((a) => (
                          <tr key={a.id} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3 font-mono text-xs font-semibold text-[#0B1F3A]">
                              {a.rollNumber}
                            </td>
                            <td className="px-6 py-3">
                              {a.courseCode} · {a.courseName}
                            </td>
                            <td className="px-6 py-3 text-right font-mono tabular-nums">
                              {a.attendedClasses}
                            </td>
                            <td className="px-6 py-3 text-right font-mono tabular-nums">
                              {a.totalClasses}
                            </td>
                            <td className="px-6 py-3 text-right font-mono font-semibold tabular-nums">
                              {Math.round((a.attendedClasses / a.totalClasses) * 100)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'marks' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveResult}
                    className="rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Enter / Update Student Marks (Sample Gradebook)
                    </h2>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700">
                          Student
                        </label>
                        <select
                          value={resStudentEmail}
                          onChange={(e) => setResStudentEmail(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          {data?.students.map((s) => (
                            <option key={s.id} value={s.email}>
                              {s.rollNumber || s.name} ({s.email})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Semester
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={8}
                          value={resSemester}
                          onChange={(e) => setResSemester(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Credits
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={6}
                          value={resCredits}
                          onChange={(e) => setResCredits(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Course Code
                        </label>
                        <input
                          type="text"
                          required
                          value={resCourseCode}
                          onChange={(e) => setResCourseCode(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Course Name
                        </label>
                        <input
                          type="text"
                          required
                          value={resCourseName}
                          onChange={(e) => setResCourseName(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Internal (0–30)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={resInternal}
                          onChange={(e) => setResInternal(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          External (0–70)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={70}
                          value={resExternal}
                          onChange={(e) => setResExternal(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="mt-4 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
                    >
                      Save Marks & Compute Grade
                    </button>
                  </form>

                  <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-6 py-3">Roll No</th>
                          <th className="px-6 py-3">Sem</th>
                          <th className="px-6 py-3">Course</th>
                          <th className="px-6 py-3 text-right">Total</th>
                          <th className="px-6 py-3 text-right">Grade</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data?.results.map((r) => (
                          <tr key={r.id}>
                            <td className="px-6 py-3 font-mono text-xs font-semibold">
                              {r.rollNumber}
                            </td>
                            <td className="px-6 py-3 font-mono text-xs">Sem {r.semester}</td>
                            <td className="px-6 py-3">
                              {r.courseCode} · {r.courseName}
                            </td>
                            <td className="px-6 py-3 text-right font-mono tabular-nums">
                              {r.totalMarks}/100
                            </td>
                            <td className="px-6 py-3 text-right font-mono font-bold text-[#1E40AF]">
                              {r.grade}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {tab === 'assignments' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleCreateAssignment}
                    className="rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Publish New Assignment
                    </h2>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        placeholder="Assignment Title"
                        value={asgTitle}
                        onChange={(e) => setAsgTitle(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          required
                          placeholder="Course Code"
                          value={asgCourseCode}
                          onChange={(e) => setAsgCourseCode(e.target.value)}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                        <input
                          type="date"
                          required
                          value={asgDueDate}
                          onChange={(e) => setAsgDueDate(e.target.value)}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="Course Name"
                        value={asgCourseName}
                        onChange={(e) => setAsgCourseName(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                      />
                      <input
                        type="number"
                        min={5}
                        max={100}
                        required
                        placeholder="Max Marks"
                        value={asgMaxMarks}
                        onChange={(e) => setAsgMaxMarks(Number(e.target.value))}
                        className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono tabular-nums"
                      />
                      <textarea
                        rows={2}
                        required
                        placeholder="Assignment instructions and deliverable summary..."
                        value={asgDesc}
                        onChange={(e) => setAsgDesc(e.target.value)}
                        className="sm:col-span-2 rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="mt-4 rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
                    >
                      Publish Assignment
                    </button>
                  </form>

                  <div className="space-y-4">
                    {data?.assignments.map((asg) => (
                      <div
                        key={asg.id}
                        className="rounded-xl border border-slate-200 bg-white p-6"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs text-slate-500">
                              {asg.courseCode} · Due {asg.dueDate}
                            </p>
                            <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
                              {asg.title}
                            </h3>
                          </div>
                          <span className="font-mono text-xs text-slate-600 tabular-nums">
                            {asg.submissions.length} submissions
                          </span>
                        </div>

                        {asg.submissions.length > 0 && (
                          <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                            {asg.submissions.map((sub) => {
                              const key = `${asg.id}::${sub.studentEmail}`;
                              const current = gradeInputs[key] || {
                                score: sub.score !== undefined ? String(sub.score) : '',
                                feedback: sub.feedback || '',
                              };
                              return (
                                <div
                                  key={sub.studentEmail}
                                  className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-semibold text-[#0B1F3A]">
                                      {sub.studentName} ({sub.rollNumber || sub.studentEmail})
                                    </span>
                                    <span className="text-slate-500">
                                      {sub.status}
                                      {typeof sub.score === 'number'
                                        ? ` · ${sub.score}/${asg.maxMarks}`
                                        : ''}
                                    </span>
                                  </div>
                                  <p className="mt-1.5 text-slate-700">{sub.note}</p>
                                  <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <input
                                      type="number"
                                      min={0}
                                      max={asg.maxMarks}
                                      placeholder={`Score / ${asg.maxMarks}`}
                                      value={current.score}
                                      onChange={(e) =>
                                        setGradeInputs((prev) => ({
                                          ...prev,
                                          [key]: { ...current, score: e.target.value },
                                        }))
                                      }
                                      className="w-28 rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono"
                                    />
                                    <input
                                      type="text"
                                      placeholder="Feedback comment"
                                      value={current.feedback}
                                      onChange={(e) =>
                                        setGradeInputs((prev) => ({
                                          ...prev,
                                          [key]: { ...current, feedback: e.target.value },
                                        }))
                                      }
                                      className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleGradeSubmission(asg.id, sub.studentEmail)
                                      }
                                      className="rounded bg-[#1E40AF] px-3 py-1.5 font-semibold text-white hover:bg-[#0B1F3A]"
                                    >
                                      Save Grade
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'notices' && (
                <form
                  onSubmit={handleSendNotice}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
                >
                  <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                    Broadcast Academic Notice to Students
                  </h2>
                  <input
                    type="text"
                    required
                    placeholder="Notice Headline"
                    value={noticeTitle}
                    onChange={(e) => setNoticeTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                  <textarea
                    rows={4}
                    required
                    placeholder="Write notice details for students..."
                    value={noticeMessage}
                    onChange={(e) => setNoticeMessage(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors"
                  >
                    Publish Academic Notice
                  </button>
                </form>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
