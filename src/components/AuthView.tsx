import React, { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, ShieldCheck, UserCheck } from 'lucide-react';
import { ApiError, apiRequest, setAuthToken } from '../lib/api';
import type { AuthStatusInfo, Department, UserAccount, UserRole } from '../types';

interface AuthViewProps {
  departments: Department[];
  initialRole?: UserRole;
  onAuthenticated: (user: UserAccount) => void;
  onBackHome: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  departments,
  initialRole = 'student',
  onAuthenticated,
  onBackHome,
}) => {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [mode, setMode] = useState<'login' | 'register' | 'activate' | 'admin-setup'>('login');
  const [authStatus, setAuthStatus] = useState<AuthStatusInfo | null>(null);

  const [email, setEmail] = useState('23501A4239@pvpsit.ac.in');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('CSE (AI & ML)');
  const [rollNumber, setRollNumber] = useState('');
  const [semester, setSemester] = useState(5);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<AuthStatusInfo>('/api/auth/status')
      .then((status) => {
        setAuthStatus(status);
        if (role === 'admin' && !status.adminClaimed) {
          setMode('admin-setup');
        }
      })
      .catch(() => {
        // Non-fatal
      });
  }, []);

  useEffect(() => {
    setError(null);
    setNotice(null);
    setPassword('');
    setConfirmPassword('');
    if (role === 'student') {
      setEmail('23501A4239@pvpsit.ac.in');
      const unclaimedStudent = authStatus?.unclaimedProfiles.find(
        (p) => p.role === 'student'
      );
      setMode(unclaimedStudent ? 'activate' : 'login');
    } else if (role === 'faculty') {
      setEmail('faculty.csm@pvpsit.ac.in');
      const unclaimedFaculty = authStatus?.unclaimedProfiles.find(
        (p) => p.role === 'faculty'
      );
      setMode(unclaimedFaculty ? 'activate' : 'login');
    } else {
      setEmail('admin@pvpsit.ac.in');
      setMode(authStatus && !authStatus.adminClaimed ? 'admin-setup' : 'login');
    }
  }, [role, authStatus]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (password.length < 6 && mode !== 'login') {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'admin-setup') {
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setLoading(false);
          return;
        }
        const res = await apiRequest<{ token: string; user: UserAccount }>(
          '/api/auth/admin/setup',
          {
            method: 'POST',
            body: JSON.stringify({
              password,
              name: name.trim() || 'PVPSIT Portal Administrator',
            }),
          }
        );
        setAuthToken(res.token);
        onAuthenticated(res.user);
        return;
      }

      if (mode === 'activate') {
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setLoading(false);
          return;
        }
        const res = await apiRequest<{ token: string; user: UserAccount }>(
          '/api/auth/claim-profile',
          {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          }
        );
        setAuthToken(res.token);
        onAuthenticated(res.user);
        return;
      }

      if (mode === 'register') {
        if (!email.toLowerCase().endsWith('@pvpsit.ac.in')) {
          setError('Registration requires an @pvpsit.ac.in email address.');
          setLoading(false);
          return;
        }
        const res = await apiRequest<{ token: string; user: UserAccount }>(
          '/api/auth/register',
          {
            method: 'POST',
            body: JSON.stringify({
              name,
              email,
              password,
              role: role === 'faculty' ? 'faculty' : 'student',
              department,
              rollNumber: role === 'student' ? rollNumber : undefined,
              semester: role === 'student' ? semester : undefined,
            }),
          }
        );
        setAuthToken(res.token);
        onAuthenticated(res.user);
        return;
      }

      // Standard login
      const res = await apiRequest<{ token: string; user: UserAccount }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({
            role,
            email: role === 'admin' ? 'admin@pvpsit.ac.in' : email,
            password,
          }),
        }
      );
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      if (
        err instanceof ApiError &&
        typeof err.data === 'object' &&
        err.data !== null &&
        'needsActivation' in err.data
      ) {
        setMode('activate');
        setNotice(
          'This sample profile has not been activated yet. Choose a password below to activate it.'
        );
      } else {
        setError(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setLoading(false);
    }
  }

  const unclaimedForRole = authStatus?.unclaimedProfiles.filter(
    (p) => p.role === role
  ) ?? [];

  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <button
        type="button"
        onClick={onBackHome}
        className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0B1F3A] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Return to PVPSIT Public Site
      </button>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl bg-[#0B1F3A] p-8 text-white">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#FDE68A]">
              PVPSIT College Connection
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-balance">
              Role-Based Academic & Campus Portals
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Sign in with your college credentials to access attendance logs, semester
              results, class timetables, assignments, fee ledgers, or administrative
              management tools.
            </p>

            <div className="mt-8 space-y-4 border-t border-white/10 pt-6 text-xs text-slate-300">
              <div>
                <p className="font-semibold text-white">Student Portal (Sample Account)</p>
                <p className="mt-0.5 font-mono text-[#FDE68A]">23501A4239@pvpsit.ac.in</p>
                <p className="mt-1 text-slate-400">
                  Preloaded with Semester V sample attendance, results, timetable, and fees.
                </p>
              </div>
              <div>
                <p className="font-semibold text-white">Faculty Portal (Sample Account)</p>
                <p className="mt-0.5 font-mono text-[#FDE68A]">faculty.csm@pvpsit.ac.in</p>
                <p className="mt-1 text-slate-400">
                  Manage attendance rosters, enter marks, and publish or grade assignments.
                </p>
              </div>
              <div>
                <p className="font-semibold text-white">Database Connection</p>
                <p className="mt-0.5 text-slate-300">
                  {authStatus?.databaseMode === 'mongodb'
                    ? 'Connected to MongoDB cluster'
                    : 'Running in persistent local sample-data mode (add MONGODB_URI for Atlas)'}
                </p>
              </div>
            </div>
          </div>

          <p className="mt-8 border-t border-white/10 pt-4 text-[11px] text-slate-400">
            JWT sessions are verified server-side with role-based access enforcement.
          </p>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-8">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['student', 'faculty', 'admin'] as UserRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                  role === r
                    ? 'bg-white text-[#0B1F3A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r} Portal
              </button>
            ))}
          </div>

          {role !== 'admin' && (
            <div className="mt-5 flex items-center gap-4 border-b border-slate-200 pb-3 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`pb-1 transition-colors ${
                  mode === 'login'
                    ? 'border-b-2 border-[#1E40AF] text-[#1E40AF]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign In
              </button>
              {unclaimedForRole.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMode('activate')}
                  className={`pb-1 transition-colors ${
                    mode === 'activate'
                      ? 'border-b-2 border-[#1E40AF] text-[#1E40AF]'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Activate Sample Account
                </button>
              )}
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`pb-1 transition-colors ${
                  mode === 'register'
                    ? 'border-b-2 border-[#1E40AF] text-[#1E40AF]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Register New Account
              </button>
            </div>
          )}

          {mode === 'admin-setup' && role === 'admin' && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                <div>
                  <p className="font-semibold">First-Run Administrator Setup</p>
                  <p className="mt-1 leading-relaxed">
                    No <span className="font-mono">ADMIN_PASSCODE</span> secret is configured
                    yet. Set your administrator password below to claim Admin access. Once
                    claimed, this setup form locks automatically.
                  </p>
                </div>
              </div>
            </div>
          )}

          {mode === 'activate' && role !== 'admin' && (
            <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-950">
              <div className="flex items-start gap-2.5">
                <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1E40AF]" />
                <div>
                  <p className="font-semibold">Activate Preloaded Sample Account</p>
                  <p className="mt-1 leading-relaxed">
                    Choose a password for{' '}
                    <span className="font-mono font-semibold">{email}</span> to claim this
                    sample profile and enter the portal immediately.
                  </p>
                </div>
              </div>
            </div>
          )}

          {notice && (
            <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
              {notice}
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {(mode === 'register' || mode === 'admin-setup') && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {mode === 'admin-setup' ? 'Administrator Name' : 'Full Name'}
                </label>
                <input
                  type="text"
                  required={mode === 'register'}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    mode === 'admin-setup'
                      ? 'PVPSIT Portal Administrator'
                      : 'Enter your full name'
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1E40AF] focus:outline-none"
                />
              </div>
            )}

            {role !== 'admin' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  PVPSIT Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="23501A4239@pvpsit.ac.in"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1E40AF] focus:outline-none"
                />
              </div>
            )}

            {mode === 'register' && role !== 'admin' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1E40AF] focus:outline-none"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                    <option value="CSE (AI & ML)">CSM — CSE (AI & ML)</option>
                  </select>
                </div>

                {role === 'student' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Roll Number
                      </label>
                      <input
                        type="text"
                        value={rollNumber}
                        onChange={(e) => setRollNumber(e.target.value)}
                        placeholder="23501A4239"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-[#1E40AF] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Semester
                      </label>
                      <select
                        value={semester}
                        onChange={(e) => setSemester(Number(e.target.value))}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#1E40AF] focus:outline-none"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                          <option key={s} value={s}>
                            Sem {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {role === 'admin' && mode === 'login'
                  ? 'Administrator Passcode'
                  : mode === 'activate' || mode === 'admin-setup'
                  ? 'Create Password (min 6 characters)'
                  : 'Password'}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1E40AF] focus:outline-none"
              />
            </div>

            {(mode === 'activate' || mode === 'admin-setup') && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1E40AF] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors"
            >
              <KeyRound className="h-4 w-4" />
              {loading
                ? 'Authenticating...'
                : mode === 'admin-setup'
                ? 'Claim Admin Access & Open Console'
                : mode === 'activate'
                ? 'Activate Account & Enter Portal'
                : mode === 'register'
                ? 'Create Account & Enter Portal'
                : `Sign In to ${role.charAt(0).toUpperCase() + role.slice(1)} Portal`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
