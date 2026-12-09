import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Calendar,
  ExternalLink,
  GraduationCap,
  MapPin,
  Phone,
  Search,
  Send,
  Users,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type {
  CampusEvent,
  Department,
  FacultyMember,
  PlacementDrive,
  UserRole,
} from '../types';

export type PublicPageId =
  | 'home'
  | 'about'
  | 'academics'
  | 'departments'
  | 'admissions'
  | 'placements'
  | 'faculty'
  | 'campus-life'
  | 'events'
  | 'contact';

export interface InstitutionInfo {
  name: string;
  shortName: string;
  established: number;
  location: string;
  sponsor: string;
  affiliation: string;
  approval: string;
  officialWebsite: string;
  notice: string;
}

interface PublicPagesProps {
  page: PublicPageId;
  institution: InstitutionInfo;
  departments: Department[];
  faculty: FacultyMember[];
  events: CampusEvent[];
  placements: PlacementDrive[];
  onNavigate: (page: PublicPageId) => void;
  onOpenPortalAuth: (role?: UserRole) => void;
  onOpenAssistant: () => void;
}

const IMAGES = {
  hero: '/src/assets/images/pvpsit_campus_hero_1796814207889.jpg',
  library: '/src/assets/images/pvpsit_academic_quad_1796814207890.jpg',
  lab: '/src/assets/images/pvpsit_robotics_lab_1796814208453.jpg',
  auditorium: '/src/assets/images/pvpsit_auditorium_event_1796814209407.jpg',
  campusLife: '/src/assets/images/pvpsit_campus_life_1796814209527.jpg',
};

const ResilientImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  fallbackLabel: string;
}> = ({ src, alt, className = '', fallbackLabel }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#0B1F3A] via-[#102B52] to-[#1E40AF] p-6 text-center text-white ${className}`}
      >
        <div>
          <Building2 className="mx-auto h-8 w-8 text-[#FDE68A]" />
          <p className="mt-2 text-xs font-semibold">{fallbackLabel}</p>
        </div>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const PublicPages: React.FC<PublicPagesProps> = ({
  page,
  institution,
  departments,
  faculty,
  events,
  placements,
  onNavigate,
  onOpenPortalAuth,
  onOpenAssistant,
}) => {
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [facultyQuery, setFacultyQuery] = useState('');
  const [facultyDeptFilter, setFacultyDeptFilter] = useState('ALL');
  const [eventCatFilter, setEventCatFilter] = useState('ALL');
  const [placementBranchFilter, setPlacementBranchFilter] = useState('ALL');

  // Contact form state
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cTopic, setCTopic] = useState('Admissions & Programs');
  const [cMessage, setCMessage] = useState('');
  const [cSending, setCSending] = useState(false);
  const [cSuccess, setCSuccess] = useState<string | null>(null);
  const [cError, setCError] = useState<string | null>(null);

  async function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCError(null);
    setCSuccess(null);
    setCSending(true);
    try {
      await apiRequest('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: cName,
          email: cEmail,
          phone: cPhone,
          topic: cTopic,
          message: cMessage,
        }),
      });
      setCSuccess(
        'Inquiry recorded. Administrative coordinators can review it inside the Admin Console.'
      );
      setCName('');
      setCEmail('');
      setCPhone('');
      setCMessage('');
    } catch (err) {
      setCError(err instanceof Error ? err.message : 'Unable to send inquiry.');
    } finally {
      setCSending(false);
    }
  }

  if (page === 'home') {
    return (
      <div>
        {/* Architectural Hero */}
        <section className="bg-[#0B1F3A] text-white">
          <div className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 lg:py-20">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-semibold tracking-wide text-[#FDE68A]">
                  Kanuru, Vijayawada · Established {institution.established}
                </p>
                <h1 className="mt-4 font-display text-[clamp(2.15rem,4vw,3.5rem)] font-bold leading-[1.1] tracking-tight text-balance">
                  Prasad V. Potluri Siddhartha Institute of Technology
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
                  PVPSIT College Connection brings together verified institutional
                  information, academic departments, campus events, and role-based Student,
                  Faculty, and Administration portals in one unified platform.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenPortalAuth('student')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#D97706] px-6 py-3 text-sm font-semibold text-white hover:bg-[#B45309] transition-colors whitespace-nowrap shrink-0"
                  >
                    Open Student Portal
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('departments')}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
                  >
                    Explore Departments
                  </button>
                  <button
                    type="button"
                    onClick={onOpenAssistant}
                    className="text-sm font-semibold text-[#FDE68A] hover:underline whitespace-nowrap shrink-0"
                  >
                    Ask Campus Assistant
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-72 overflow-hidden rounded-2xl border border-white/15 sm:h-96 lg:h-full lg:min-h-[380px]">
                  <ResilientImage
                    src={IMAGES.hero}
                    alt="PVPSIT Kanuru Vijayawada Campus Building"
                    fallbackLabel="PVPSIT Kanuru Campus"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Verified Institutional Governance Strip */}
            <div className="mt-12 grid grid-cols-1 gap-6 border-t border-white/15 pt-8 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs font-medium text-slate-400">Sponsoring Body</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  Siddhartha Academy (SAGTE)
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">University Affiliation</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  JNTUK, Kakinada
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Statutory Approval</p>
                <p className="mt-1 text-sm font-semibold text-white">
                  AICTE, New Delhi
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-400">Official Portal</p>
                <a
                  href={institution.officialWebsite}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#FDE68A] hover:underline"
                >
                  pvpsiddhartha.ac.in
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Transparency Banner */}
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-[1360px] px-4 py-3 text-xs text-slate-600 sm:px-6">
            <span className="font-semibold text-[#B45309]">Data Transparency:</span>{' '}
            {institution.notice}
          </div>
        </div>

        {/* Portals & Capabilities Bento */}
        <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#1E40AF]">
                Unified College Workspace
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] text-balance">
                Three Role-Based Portals Connected to One Database
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenPortalAuth('faculty')}
              className="text-sm font-semibold text-[#1E40AF] hover:underline whitespace-nowrap shrink-0"
            >
              Sign in as Faculty or Admin
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-8">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  01 · Student Academic Workspace
                </p>
                <h3 className="mt-2 font-display text-2xl font-bold text-[#0B1F3A]">
                  Attendance, Results, Timetable, Assignments & Fees
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Built around student roll profiles such as{' '}
                  <span className="font-mono font-medium text-[#0B1F3A]">
                    23501A4239@pvpsit.ac.in
                  </span>
                  . Track course attendance against the 75% threshold, inspect semester
                  grades, submit assignments, and view sample fee receipts.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => onOpenPortalAuth('student')}
                  className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
                >
                  Launch Student Portal
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('academics')}
                  className="text-xs font-semibold text-slate-700 hover:text-[#1E40AF] whitespace-nowrap shrink-0"
                >
                  Academic Structure
                </button>
              </div>
            </div>

            <div className="lg:col-span-3 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  02 · Faculty Console
                </p>
                <h3 className="mt-2 font-display text-lg font-bold text-[#0B1F3A]">
                  Attendance, Marks & Grading
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Update class attendance rosters, record internal and external marks with
                  automatic grade computation, and review student submissions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenPortalAuth('faculty')}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] hover:underline"
              >
                Faculty Sign In <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="lg:col-span-3 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  03 · Admin CRUD
                </p>
                <h3 className="mt-2 font-display text-lg font-bold text-[#0B1F3A]">
                  Institutional Control Panel
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Manage departments, faculty directory profiles, campus events,
                  placement notices, users, and public inquiries in real time.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenPortalAuth('admin')}
                className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] hover:underline"
              >
                Admin Console <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Departments & Labs Showcase */}
        <section className="border-y border-slate-200 bg-white py-16">
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-slate-200">
                  <ResilientImage
                    src={IMAGES.lab}
                    alt="PVPSIT Computing and AI Systems Laboratory"
                    fallbackLabel="Engineering Laboratories"
                    className="h-80 w-full object-cover"
                  />
                </div>
              </div>
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold text-[#1E40AF]">
                  Engineering & Management Disciplines
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold text-[#0B1F3A] text-balance">
                  Explore {departments.length} Academic Departments
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  From foundational Computer Science, AI & Machine Learning, and Data
                  Science to Electronics, Electrical, Mechanical, Civil Engineering, and
                  MBA programs.
                </p>
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {departments.slice(0, 6).map((dept) => (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => onNavigate('departments')}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-left hover:border-[#1E40AF] transition-colors"
                    >
                      <p className="font-mono text-xs font-semibold text-[#1E40AF]">
                        {dept.code}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#0B1F3A]">
                        {dept.name}
                      </p>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('departments')}
                  className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0B1F3A] hover:text-[#1E40AF]"
                >
                  View all departments & laboratories <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Events & Campus Life Preview */}
        <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#B45309]">
                Sample Campus Calendar
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-[#0B1F3A]">
                Upcoming Symposia & Campus Events
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="text-sm font-semibold text-[#1E40AF] hover:underline"
            >
              All Campus Events
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <ResilientImage
                src={IMAGES.auditorium}
                alt="PVPSIT Academic Auditorium"
                fallbackLabel="PVPSIT Auditorium"
                className="h-64 w-full object-cover"
              />
              <div className="p-6">
                <p className="text-xs text-slate-500">
                  Kanuru Campus · Central Auditorium
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#0B1F3A]">
                  Campus Life & Student Chapters
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Explore student clubs, technical hackathons, cultural celebrations, and
                  athletics facilities across PVPSIT.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('campus-life')}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] hover:underline"
                >
                  Explore Campus Life <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
              {events.slice(0, 4).map((ev) => (
                <div key={ev.id} className="p-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#1E40AF]">{ev.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{ev.date}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.venue}</span>
                    {ev.isSample && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#B45309]">Sample Entry</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold text-[#0B1F3A]">
                    {ev.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">{ev.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (page === 'about') {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 space-y-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold text-[#1E40AF]">
              About PVPSIT · Established {institution.established}
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-[#0B1F3A] text-balance">
              {institution.name}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Located in Kanuru, Vijayawada, PVPSIT is sponsored by{' '}
              {institution.sponsor}, affiliated to {institution.affiliation}, and
              approved by {institution.approval}.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2 text-sm">
              <div>
                <p className="text-xs font-medium text-slate-500">Campus Location</p>
                <p className="mt-1 font-semibold text-[#0B1F3A]">{institution.location}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Official Website</p>
                <a
                  href={institution.officialWebsite}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 font-semibold text-[#1E40AF] hover:underline"
                >
                  pvpsiddhartha.ac.in <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
          <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-slate-200">
            <ResilientImage
              src={IMAGES.hero}
              alt="PVPSIT Kanuru Campus"
              fallbackLabel="PVPSIT Campus"
              className="h-80 w-full object-cover"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
            Institutional Integrity & Sample Data Policy
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {institution.notice} For verified official accreditation records, statutory
            approvals, mandatory disclosures, and governing policies, always consult{' '}
            <a
              href={institution.officialWebsite}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#1E40AF] hover:underline"
            >
              pvpsiddhartha.ac.in
            </a>
            .
          </p>
        </div>
      </div>
    );
  }

  if (page === 'academics') {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 space-y-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-[#1E40AF]">
              Academic Framework · Affiliated to JNTUK
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold text-[#0B1F3A] text-balance">
              Undergraduate & Postgraduate Engineering Academics
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              PVPSIT delivers 4-year B.Tech engineering programs and postgraduate MBA
              education structured around laboratory immersion, continuous internal
              assessment, and university-regulated end-semester examinations.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('departments')}
                className="rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
              >
                Browse Departments
              </button>
              <button
                type="button"
                onClick={() => onOpenPortalAuth('student')}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-[#0B1F3A] hover:border-[#1E40AF]"
              >
                View Sample Timetable & Results
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 overflow-hidden rounded-2xl border border-slate-200">
            <ResilientImage
              src={IMAGES.library}
              alt="PVPSIT Central Library and Learning Commons"
              fallbackLabel="Central Library"
              className="h-80 w-full object-cover"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <BookOpen className="h-5 w-5 text-[#1E40AF]" />
            <h2 className="mt-4 font-display text-lg font-bold text-[#0B1F3A]">
              Continuous Assessment
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Sample portal gradebooks demonstrate the 30-mark internal and 70-mark
              external split across theory and laboratory courses.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <GraduationCap className="h-5 w-5 text-[#1E40AF]" />
            <h2 className="mt-4 font-display text-lg font-bold text-[#0B1F3A]">
              Central Library & Digital Commons
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Dedicated reading halls, technical reference collections, and digital
              learning terminals supporting coursework and project research.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <Calendar className="h-5 w-5 text-[#1E40AF]" />
            <h2 className="mt-4 font-display text-lg font-bold text-[#0B1F3A]">
              Academic Calendar & Notices
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Official academic calendars and exam notifications are published by PVPSIT
              administration; sample schedules appear in the Student Portal.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'departments') {
    const filteredDepts =
      deptFilter === 'ALL'
        ? departments
        : deptFilter === 'COMPUTING'
        ? departments.filter((d) => ['CSE', 'CSM', 'CSD', 'IT'].includes(d.code))
        : deptFilter === 'CORE'
        ? departments.filter((d) => ['ECE', 'EEE', 'ME', 'CE'].includes(d.code))
        : departments.filter((d) => d.code === 'MBA');

    return (
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#1E40AF]">
              Academic Departments ({departments.length})
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold text-[#0B1F3A]">
              Engineering & Management Programs
            </h1>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'COMPUTING', label: 'Computing & AI' },
              { id: 'CORE', label: 'Core Engineering' },
              { id: 'PG', label: 'Management' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setDeptFilter(f.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  deptFilter === f.id
                    ? 'bg-white text-[#0B1F3A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredDepts.map((dept) => (
            <div
              key={dept.id}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-mono font-bold text-[#1E40AF]">{dept.code}</span>
                <span>{dept.intakeLabel}</span>
              </div>
              <h2 className="mt-2 font-display text-xl font-bold text-[#0B1F3A]">
                {dept.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {dept.shortDescription}
              </p>
              <div className="mt-4 border-t border-slate-100 pt-4 text-xs text-slate-600 space-y-1.5">
                <p>
                  <span className="font-semibold text-slate-800">Key Laboratories:</span>{' '}
                  {dept.labs.join(' · ') || 'Department Laboratories'}
                </p>
                <p>
                  <span className="font-semibold text-slate-800">Focus Areas:</span>{' '}
                  {dept.focusAreas.join(' · ') || 'Core Curriculum'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'admissions') {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 space-y-10">
        <div>
          <p className="text-xs font-semibold text-[#1E40AF]">
            Admissions Guidance · Kanuru Campus
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold text-[#0B1F3A]">
            Admissions Pathways & Counseling Information
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600">
            Admissions to B.Tech and MBA programs at PVPSIT follow Andhra Pradesh state
            counseling norms (APSCHE / AP EAPCET / AP ECET / AP ICET) and institutional
            guidelines published on the official PVPSIT website.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="font-mono text-xs font-semibold text-[#1E40AF]">01 · B.Tech</p>
            <h2 className="mt-2 font-display text-lg font-bold text-[#0B1F3A]">
              First-Year Engineering Entry
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Convener quota seats via AP EAPCET counseling and Category-B admissions per
              state regulatory notifications.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="font-mono text-xs font-semibold text-[#1E40AF]">
              02 · Lateral Entry
            </p>
            <h2 className="mt-2 font-display text-lg font-bold text-[#0B1F3A]">
              Diploma to Second Year
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Diploma holders enter directly into Semester III through AP ECET state
              counseling allotments.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="font-mono text-xs font-semibold text-[#1E40AF]">03 · MBA</p>
            <h2 className="mt-2 font-display text-lg font-bold text-[#0B1F3A]">
              Postgraduate Management
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Admissions via AP ICET counseling and institutional eligibility criteria
              notified each academic cycle.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
              Official Fee Structure, Cutoffs & Policies
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              To avoid misleading estimates, official fee notifications, rank cutoffs,
              and seat matrices are not simulated here. Consult{' '}
              <span className="font-semibold text-[#0B1F3A]">pvpsiddhartha.ac.in</span>{' '}
              or submit an inquiry to the Admissions Desk.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="rounded-lg bg-[#0B1F3A] px-5 py-3 text-xs font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
          >
            Contact Admissions Office
          </button>
        </div>
      </div>
    );
  }

  if (page === 'placements') {
    const filteredPlacements =
      placementBranchFilter === 'ALL'
        ? placements
        : placements.filter((p) => p.eligibleBranches.includes(placementBranchFilter));

    return (
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#B45309]">
              Sample Placement Schedule · Verify Official Records with T&P Cell
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold text-[#0B1F3A]">
              Training & Placement Portal
            </h1>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {['ALL', 'CSE', 'CSM', 'IT', 'ECE', 'EEE', 'ME'].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setPlacementBranchFilter(b)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  placementBranchFilter === b
                    ? 'bg-white text-[#0B1F3A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <span className="font-semibold">Sample Data Notice:</span> The drive entries
          below are sample demonstration records managed via the Admin Console. Official
          PVPSIT placement statistics and recruiter records are published exclusively by the
          PVPSIT Training & Placement Cell.
        </div>

        <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
          {filteredPlacements.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-4 p-6"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-[#1E40AF]">{p.status}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{p.driveDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>Eligible: {p.eligibleBranches.join(', ')}</span>
                </div>
                <h2 className="mt-1 font-display text-lg font-bold text-[#0B1F3A]">
                  {p.company} — {p.role}
                </h2>
                <p className="mt-1 text-xs text-slate-600">{p.packageNote}</p>
              </div>
              <span className="text-xs font-semibold text-[#B45309]">Sample Entry</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'faculty') {
    const filteredFaculty = faculty.filter((f) => {
      const matchesDept =
        facultyDeptFilter === 'ALL' || f.department === facultyDeptFilter;
      const q = facultyQuery.trim().toLowerCase();
      const matchesQ =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.specialization.toLowerCase().includes(q) ||
        f.department.toLowerCase().includes(q);
      return matchesDept && matchesQ;
    });
    const uniqueDepts = Array.from(new Set(faculty.map((f) => f.department)));

    return (
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 space-y-8">
        <div>
          <p className="text-xs font-semibold text-[#1E40AF]">
            Faculty Directory · Sample Demonstration Entries
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold text-[#0B1F3A]">
            Teaching & Research Faculty
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={facultyQuery}
              onChange={(e) => setFacultyQuery(e.target.value)}
              placeholder="Search faculty by name, department, or research area..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#1E40AF] focus:outline-none"
            />
          </div>
          <select
            value={facultyDeptFilter}
            onChange={(e) => setFacultyDeptFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm"
          >
            <option value="ALL">All Departments</option>
            {uniqueDepts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredFaculty.map((f) => (
            <div
              key={f.id}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <p className="text-xs font-medium text-slate-500">
                {f.department} · {f.officeRoom}
              </p>
              <h2 className="mt-1.5 font-display text-lg font-bold text-[#0B1F3A]">
                {f.name}
              </h2>
              <p className="text-xs font-semibold text-[#1E40AF]">{f.designation}</p>
              <p className="mt-3 text-sm text-slate-600">{f.specialization}</p>
              <p className="mt-4 border-t border-slate-100 pt-3 font-mono text-xs text-slate-500">
                {f.email}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (page === 'campus-life') {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 space-y-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-[#1E40AF]">
              Student Life at Kanuru Campus
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold text-[#0B1F3A] text-balance">
              Clubs, Technical Societies, Athletics & Campus Commons
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Beyond classrooms and laboratories, PVPSIT students organize coding
              chapters, IEEE/CSI technical activities, cultural festivals, NSS
              community outreach, and inter-collegiate athletics.
            </p>
          </div>
          <div className="lg:col-span-6 overflow-hidden rounded-2xl border border-slate-200">
            <ResilientImage
              src={IMAGES.campusLife}
              alt="PVPSIT Campus Courtyard and Student Activity Pavilion"
              fallbackLabel="Campus Life Pavilion"
              className="h-80 w-full object-cover"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <Users className="h-5 w-5 text-[#1E40AF]" />
            <h2 className="mt-3 font-display text-lg font-bold text-[#0B1F3A]">
              Technical & Coding Chapters
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Peer coding circles, AI study groups, robotics showcases, and project
              mentorship led by senior students and faculty coordinators.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <Building2 className="h-5 w-5 text-[#1E40AF]" />
            <h2 className="mt-3 font-display text-lg font-bold text-[#0B1F3A]">
              Auditorium & Seminar Halls
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Dedicated acoustic auditoriums and department seminar halls hosting guest
              lectures, symposia, and workshops.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <Calendar className="h-5 w-5 text-[#1E40AF]" />
            <h2 className="mt-3 font-display text-lg font-bold text-[#0B1F3A]">
              Sports & Wellness Facilities
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Outdoor courts, track fields, and indoor games coordinated by the
              Department of Physical Education.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'events') {
    const filteredEvents =
      eventCatFilter === 'ALL'
        ? events
        : events.filter((e) => e.category === eventCatFilter);

    return (
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#B45309]">
              Campus Events & Symposia (Sample Calendar)
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold text-[#0B1F3A]">
              Workshops, Hackathons & Campus Gatherings
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {['ALL', 'Technical', 'Academic', 'Placement', 'Sports', 'Cultural'].map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setEventCatFilter(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    eventCatFilter === cat
                      ? 'bg-white text-[#0B1F3A] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat === 'ALL' ? 'All Events' : cat}
                </button>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredEvents.map((ev) => (
            <div
              key={ev.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-[#1E40AF]">{ev.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{ev.date}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ev.time}</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-[#0B1F3A]">
                  {ev.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600">{ev.summary}</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                <span>
                  {ev.venue} · {ev.department}
                </span>
                <span className="font-semibold text-[#0B1F3A]">
                  {ev.registrationOpen ? 'Open' : 'Scheduled'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Contact Page
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#1E40AF]">
              Campus Contact & Inquiries
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold text-[#0B1F3A]">
              Connect with PVPSIT Kanuru
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Send academic, admissions, or portal inquiries directly to the PVPSIT
              administration console.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1E40AF]" />
              <div>
                <p className="font-semibold text-[#0B1F3A]">Campus Address</p>
                <p className="text-slate-600">{institution.location}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#1E40AF]" />
              <div>
                <p className="font-semibold text-[#0B1F3A]">Official Directory</p>
                <a
                  href={institution.officialWebsite}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#1E40AF] hover:underline"
                >
                  www.pvpsiddhartha.ac.in
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-8">
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
            Submit an Inquiry
          </h2>
          {cSuccess && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
              {cSuccess}
            </div>
          )}
          {cError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {cError}
            </div>
          )}

          <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="Your full name"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={cEmail}
                  onChange={(e) => setCEmail(e.target.value)}
                  placeholder="23501A4239@pvpsit.ac.in"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Inquiry Topic
                </label>
                <select
                  value={cTopic}
                  onChange={(e) => setCTopic(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="Admissions & Programs">Admissions & Programs</option>
                  <option value="Student Portal Support">Student Portal Support</option>
                  <option value="Training & Placement Cell">Training & Placement Cell</option>
                  <option value="General Campus Office">General Campus Office</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Message
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                value={cMessage}
                onChange={(e) => setCMessage(e.target.value)}
                placeholder="Write your question or request (minimum 10 characters)..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={cSending}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-6 py-3 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              {cSending ? 'Submitting...' : 'Send Inquiry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
