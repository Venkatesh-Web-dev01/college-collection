import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import {
  clearSessionCookie,
  extractBearerOrCookieToken,
  hashPassword,
  requireAuth,
  requireRole,
  sanitizeUser,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
  type AuthenticatedRequest,
} from './server/auth';
import { askCampusAssistant } from './server/gemini';
import { VERIFIED_INSTITUTIONAL_PROFILE, type SeedUser } from './server/seedData';
import { db, getDatabaseMode, initDatabase } from './server/store';

const PORT = 3000;

function computeGrade(totalMarks: number): { grade: string; gradePoints: number } {
  if (totalMarks >= 90) return { grade: 'S', gradePoints: 10 };
  if (totalMarks >= 80) return { grade: 'A+', gradePoints: 9 };
  if (totalMarks >= 70) return { grade: 'A', gradePoints: 8 };
  if (totalMarks >= 60) return { grade: 'B+', gradePoints: 7 };
  if (totalMarks >= 50) return { grade: 'B', gradePoints: 6 };
  if (totalMarks >= 40) return { grade: 'C', gradePoints: 5 };
  return { grade: 'F', gradePoints: 0 };
}

function getValidationError(error: z.ZodError): string {
  return error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`).join('; ');
}

async function startServer() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, databaseMode: getDatabaseMode() });
  });

  // Auth status for first-run claim / setup UI
  app.get('/api/auth/status', async (_req, res) => {
    const adminEnv = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const claimedHash = await db.getConfig('adminPasswordHash');
    const users = await db.listUsers();
    const unclaimedProfiles = users
      .filter((u) => u.passwordHash === null)
      .map((u) => ({
        email: u.email,
        name: u.name,
        role: u.role,
        department: u.department,
      }));

    res.json({
      adminConfiguredViaEnv: adminEnv,
      adminClaimed: adminEnv || Boolean(claimedHash),
      databaseMode: getDatabaseMode(),
      unclaimedProfiles,
    });
  });

  // One-time Admin Setup (only active when ADMIN_PASSCODE env is unset and no admin hash exists)
  app.post('/api/auth/admin/setup', async (req, res) => {
    const schema = z.object({
      password: z.string().min(6, 'Admin password must be at least 6 characters').max(128),
      name: z.string().min(2).max(80).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: getValidationError(parsed.error) });
      return;
    }

    if (process.env.ADMIN_PASSCODE?.trim()) {
      res.status(409).json({
        error: 'Admin passcode is configured via environment secrets. Sign in with that passcode.',
      });
      return;
    }

    const existingHash = await db.getConfig('adminPasswordHash');
    if (existingHash) {
      res.status(409).json({
        error: 'Admin access has already been claimed. Please sign in with your Admin password.',
      });
      return;
    }

    const hash = await hashPassword(parsed.data.password);
    await db.setConfig('adminPasswordHash', hash);
    const adminName = parsed.data.name?.trim() || 'PVPSIT Portal Administrator';
    await db.setConfig('adminDisplayName', adminName);

    const adminUser = {
      id: 'usr-admin-root',
      name: adminName,
      email: 'admin@pvpsit.ac.in',
      role: 'admin' as const,
      department: 'Administration',
      createdAt: new Date().toISOString(),
    };
    const token = signSessionToken(adminUser);
    setSessionCookie(req, res, token);
    res.status(201).json({ token, user: adminUser });
  });

  // One-time claim for unclaimed sample student/faculty profiles
  app.post('/api/auth/claim-profile', async (req, res) => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(6, 'Password must be at least 6 characters').max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: getValidationError(parsed.error) });
      return;
    }

    const user = await db.findUserByEmail(parsed.data.email);
    if (!user) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    if (user.passwordHash !== null) {
      res.status(409).json({ error: 'This account is already activated. Please sign in.' });
      return;
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const updated = await db.updateUser(user.id, { passwordHash });
    if (!updated) {
      res.status(500).json({ error: 'Unable to activate profile.' });
      return;
    }

    const sanitized = sanitizeUser(updated);
    const token = signSessionToken(sanitized);
    setSessionCookie(req, res, token);
    res.status(200).json({ token, user: sanitized });
  });

  // Standard Registration for Student or Faculty (@pvpsit.ac.in)
  app.post('/api/auth/register', async (req, res) => {
    const schema = z.object({
      name: z.string().min(2).max(100),
      email: z
        .string()
        .email()
        .refine((v) => v.toLowerCase().endsWith('@pvpsit.ac.in'), {
          message: 'Please use an official @pvpsit.ac.in email address',
        }),
      password: z.string().min(6).max(128),
      role: z.enum(['student', 'faculty']),
      department: z.string().min(2).max(80),
      rollNumber: z.string().max(30).optional(),
      employeeId: z.string().max(30).optional(),
      semester: z.number().int().min(1).max(8).optional(),
      section: z.string().max(10).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: getValidationError(parsed.error) });
      return;
    }

    const existing = await db.findUserByEmail(parsed.data.email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const newUser: SeedUser = {
      id: `usr-${Date.now()}`,
      name: parsed.data.name.trim(),
      email: parsed.data.email.trim().toLowerCase(),
      role: parsed.data.role,
      department: parsed.data.department.trim(),
      rollNumber:
        parsed.data.role === 'student'
          ? (parsed.data.rollNumber?.trim() ||
              parsed.data.email.split('@')[0].toUpperCase())
          : undefined,
      employeeId:
        parsed.data.role === 'faculty'
          ? parsed.data.employeeId?.trim() || `PVPSIT-FAC-${Math.floor(100 + Math.random() * 899)}`
          : undefined,
      semester: parsed.data.role === 'student' ? parsed.data.semester ?? 5 : undefined,
      section: parsed.data.role === 'student' ? parsed.data.section ?? 'A' : undefined,
      passwordHash,
      isSample: false,
      createdAt: new Date().toISOString(),
    };

    const created = await db.createUser(newUser);
    const sanitized = sanitizeUser(created);
    const token = signSessionToken(sanitized);
    setSessionCookie(req, res, token);
    res.status(201).json({ token, user: sanitized });
  });

  // Login
  app.post('/api/auth/login', async (req, res) => {
    const schema = z.object({
      role: z.enum(['student', 'faculty', 'admin']).optional(),
      email: z.string().optional(),
      password: z.string().min(1, 'Password is required'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: getValidationError(parsed.error) });
      return;
    }

    const { role, email, password } = parsed.data;

    // Admin login path
    if (role === 'admin' || email?.trim().toLowerCase() === 'admin@pvpsit.ac.in') {
      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      if (envPasscode) {
        if (password !== envPasscode) {
          res.status(401).json({ error: 'Invalid administrator credentials.' });
          return;
        }
      } else {
        const storedHash = await db.getConfig('adminPasswordHash');
        if (!storedHash) {
          res.status(403).json({
            error: 'Admin access is not yet set up. Use the First-Run Admin Setup tab.',
          });
          return;
        }
        const ok = await verifyPassword(password, storedHash);
        if (!ok) {
          res.status(401).json({ error: 'Invalid administrator credentials.' });
          return;
        }
      }

      const adminName =
        (await db.getConfig('adminDisplayName')) || 'PVPSIT Portal Administrator';
      const adminUser = {
        id: 'usr-admin-root',
        name: adminName,
        email: 'admin@pvpsit.ac.in',
        role: 'admin' as const,
        department: 'Administration',
        createdAt: new Date().toISOString(),
      };
      const token = signSessionToken(adminUser);
      setSessionCookie(req, res, token);
      res.json({ token, user: adminUser });
      return;
    }

    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Please provide a valid college email address.' });
      return;
    }

    const user = await db.findUserByEmail(email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (role && user.role !== role) {
      res.status(403).json({
        error: `This email belongs to a ${user.role} account. Switch to the ${user.role} portal tab.`,
      });
      return;
    }
    if (user.passwordHash === null) {
      res.status(409).json({
        error: 'This sample profile has not been activated yet. Use Activate Sample Account to set your password.',
        needsActivation: true,
      });
      return;
    }

    const match = await verifyPassword(password, user.passwordHash);
    if (!match) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const sanitized = sanitizeUser(user);
    const token = signSessionToken(sanitized);
    setSessionCookie(req, res, token);
    res.json({ token, user: sanitized });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    if (req.user.role === 'admin') {
      res.json({
        user: {
          id: req.user.sub,
          name: req.user.name,
          email: req.user.email,
          role: 'admin',
          department: req.user.department,
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }
    const found = await db.findUserByEmail(req.user.email);
    if (!found) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: sanitizeUser(found) });
  });

  // Public overview
  app.get('/api/public/overview', async (_req, res) => {
    const [departments, faculty, events, placements] = await Promise.all([
      db.listDepartments(),
      db.listFaculty(),
      db.listEvents(),
      db.listPlacements(),
    ]);
    res.json({
      institution: VERIFIED_INSTITUTIONAL_PROFILE,
      departments,
      faculty,
      events,
      placements,
    });
  });

  // Global search
  app.get('/api/public/search', async (req, res) => {
    const q = String(req.query.q ?? '').trim().toLowerCase();
    if (!q) {
      res.json({ departments: [], faculty: [], events: [], placements: [] });
      return;
    }
    const [departments, faculty, events, placements] = await Promise.all([
      db.listDepartments(),
      db.listFaculty(),
      db.listEvents(),
      db.listPlacements(),
    ]);

    res.json({
      departments: departments.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.code.toLowerCase().includes(q) ||
          d.shortDescription.toLowerCase().includes(q)
      ),
      faculty: faculty.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.department.toLowerCase().includes(q) ||
          f.specialization.toLowerCase().includes(q)
      ),
      events: events.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q)
      ),
      placements: placements.filter(
        (p) =>
          p.company.toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q) ||
          p.eligibleBranches.some((b) => b.toLowerCase().includes(q))
      ),
    });
  });

  // Contact / Inquiry submission
  app.post('/api/public/contact', async (req, res) => {
    const schema = z.object({
      name: z.string().min(2).max(100),
      email: z.string().email(),
      phone: z.string().min(7).max(20),
      topic: z.string().min(2).max(80),
      message: z.string().min(10).max(2000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: getValidationError(parsed.error) });
      return;
    }
    const inquiry = await db.createInquiry({
      id: `inq-${Date.now()}`,
      ...parsed.data,
      createdAt: new Date().toISOString(),
      status: 'New',
    });
    res.status(201).json({ inquiry });
  });

  // Notifications (scoped cleanly based on optional auth)
  app.get('/api/notifications', async (req, res) => {
    const { token } = extractBearerOrCookieToken(req);
    const decoded = token ? verifySessionToken(token) : null;
    const list = await db.listNotifications(
      decoded?.role ?? 'all',
      decoded?.email
    );
    res.json({ notifications: list });
  });

  app.post('/api/notifications/:id/read', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const updated = await db.markNotificationRead(String(req.params.id), req.user.email);
    if (!updated) {
      res.status(404).json({ error: 'Notification not found' });
      return;
    }
    res.json({ notification: updated });
  });

  // Student Portal APIs
  app.get(
    '/api/student/dashboard',
    requireAuth,
    requireRole('student', 'admin'),
    async (req: AuthenticatedRequest, res) => {
      const targetEmail =
        req.user?.role === 'admin' && req.query.email
          ? String(req.query.email).toLowerCase()
          : req.user!.email.toLowerCase();

      const user = await db.findUserByEmail(targetEmail);
      const department = user?.department || req.user!.department || 'CSE (AI & ML)';

      const [attendance, results, timetable, assignments, fees] = await Promise.all([
        db.listAttendance(targetEmail),
        db.listResults(targetEmail),
        db.listTimetable(department),
        db.listAssignments(),
        db.listFees(targetEmail),
      ]);

      const scopedAssignments = assignments.filter(
        (a) =>
          a.department === department ||
          a.submissions.some((s) => s.studentEmail.toLowerCase() === targetEmail)
      );

      res.json({
        attendance,
        results,
        timetable,
        assignments: scopedAssignments,
        fees,
      });
    }
  );

  app.post(
    '/api/student/assignments/:id/submit',
    requireAuth,
    requireRole('student'),
    async (req: AuthenticatedRequest, res) => {
      const schema = z.object({
        note: z.string().min(4, 'Submission note must be at least 4 characters').max(1500),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: getValidationError(parsed.error) });
        return;
      }

      const assignments = await db.listAssignments();
      const target = assignments.find((a) => a.id === String(req.params.id));
      if (!target) {
        res.status(404).json({ error: 'Assignment not found' });
        return;
      }

      const studentUser = await db.findUserByEmail(req.user!.email);
      const existingIdx = target.submissions.findIndex(
        (s) => s.studentEmail.toLowerCase() === req.user!.email.toLowerCase()
      );
      const entry = {
        studentEmail: req.user!.email.toLowerCase(),
        studentName: req.user!.name,
        rollNumber: studentUser?.rollNumber,
        submittedAt: new Date().toISOString(),
        note: parsed.data.note.trim(),
        status: 'Submitted' as const,
      };
      const updatedSubmissions = [...target.submissions];
      if (existingIdx !== -1) {
        updatedSubmissions[existingIdx] = {
          ...updatedSubmissions[existingIdx],
          ...entry,
        };
      } else {
        updatedSubmissions.push(entry);
      }

      const updated = await db.updateAssignment(target.id, {
        submissions: updatedSubmissions,
      });
      res.json({ assignment: updated });
    }
  );

  app.post(
    '/api/student/fees/:id/pay',
    requireAuth,
    requireRole('student'),
    async (req: AuthenticatedRequest, res) => {
      const fees = await db.listFees(req.user!.email);
      const target = fees.find((f) => f.id === String(req.params.id));
      if (!target) {
        res.status(404).json({ error: 'Fee record not found for your account.' });
        return;
      }
      const updated = await db.updateFee(target.id, {
        paidAmountInr: target.amountInr,
        status: 'Paid',
        receiptRef: `SAMPLE-REC-${Date.now().toString().slice(-6)}`,
      });
      res.json({ fee: updated });
    }
  );

  // Faculty Portal APIs
  app.get(
    '/api/faculty/dashboard',
    requireAuth,
    requireRole('faculty', 'admin'),
    async (_req, res) => {
      const [users, attendance, results, assignments, timetable] = await Promise.all([
        db.listUsers(),
        db.listAttendance(),
        db.listResults(),
        db.listAssignments(),
        db.listTimetable(),
      ]);
      const students = users.filter((u) => u.role === 'student').map(sanitizeUser);
      res.json({ students, attendance, results, assignments, timetable });
    }
  );

  app.post(
    '/api/faculty/attendance',
    requireAuth,
    requireRole('faculty', 'admin'),
    async (req: AuthenticatedRequest, res) => {
      const schema = z.object({
        id: z.string().optional(),
        studentEmail: z.string().email(),
        rollNumber: z.string().min(3).max(30),
        courseCode: z.string().min(2).max(20),
        courseName: z.string().min(2).max(120),
        totalClasses: z.number().int().min(1).max(300),
        attendedClasses: z.number().int().min(0).max(300),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: getValidationError(parsed.error) });
        return;
      }
      if (parsed.data.attendedClasses > parsed.data.totalClasses) {
        res.status(400).json({
          error: 'Attended classes cannot exceed total classes held.',
        });
        return;
      }
      const record = await db.upsertAttendance(parsed.data.id, {
        studentEmail: parsed.data.studentEmail.toLowerCase(),
        rollNumber: parsed.data.rollNumber.trim().toUpperCase(),
        courseCode: parsed.data.courseCode.trim().toUpperCase(),
        courseName: parsed.data.courseName.trim(),
        totalClasses: parsed.data.totalClasses,
        attendedClasses: parsed.data.attendedClasses,
        lastUpdated: new Date().toISOString(),
        updatedBy: req.user!.name,
        isSample: true,
      });
      res.status(201).json({ attendance: record });
    }
  );

  app.post(
    '/api/faculty/results',
    requireAuth,
    requireRole('faculty', 'admin'),
    async (req, res) => {
      const schema = z.object({
        id: z.string().optional(),
        studentEmail: z.string().email(),
        rollNumber: z.string().min(3).max(30),
        semester: z.number().int().min(1).max(8),
        courseCode: z.string().min(2).max(20),
        courseName: z.string().min(2).max(120),
        credits: z.number().min(1).max(6),
        internalMarks: z.number().int().min(0).max(30),
        externalMarks: z.number().int().min(0).max(70),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: getValidationError(parsed.error) });
        return;
      }
      const totalMarks = parsed.data.internalMarks + parsed.data.externalMarks;
      const { grade, gradePoints } = computeGrade(totalMarks);
      const record = await db.createOrUpdateResult(parsed.data.id, {
        studentEmail: parsed.data.studentEmail.toLowerCase(),
        rollNumber: parsed.data.rollNumber.trim().toUpperCase(),
        semester: parsed.data.semester,
        courseCode: parsed.data.courseCode.trim().toUpperCase(),
        courseName: parsed.data.courseName.trim(),
        credits: parsed.data.credits,
        internalMarks: parsed.data.internalMarks,
        externalMarks: parsed.data.externalMarks,
        totalMarks,
        grade,
        gradePoints,
        publishedAt: new Date().toISOString(),
        isSample: true,
      });
      res.status(201).json({ result: record });
    }
  );

  app.post(
    '/api/faculty/assignments',
    requireAuth,
    requireRole('faculty', 'admin'),
    async (req: AuthenticatedRequest, res) => {
      const schema = z.object({
        title: z.string().min(3).max(140),
        courseCode: z.string().min(2).max(20),
        courseName: z.string().min(2).max(120),
        department: z.string().min(2).max(80),
        semester: z.number().int().min(1).max(8),
        dueDate: z.string().min(4).max(30),
        description: z.string().min(5).max(2000),
        maxMarks: z.number().int().min(5).max(100),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: getValidationError(parsed.error) });
        return;
      }
      const created = await db.createAssignment({
        id: `asg-${Date.now()}`,
        ...parsed.data,
        facultyEmail: req.user!.email,
        facultyName: req.user!.name,
        createdAt: new Date().toISOString(),
        submissions: [],
        isSample: true,
      });
      res.status(201).json({ assignment: created });
    }
  );

  app.patch(
    '/api/faculty/assignments/:id/grade',
    requireAuth,
    requireRole('faculty', 'admin'),
    async (req, res) => {
      const schema = z.object({
        studentEmail: z.string().email(),
        score: z.number().min(0).max(100),
        feedback: z.string().max(500).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: getValidationError(parsed.error) });
        return;
      }
      const assignments = await db.listAssignments();
      const target = assignments.find((a) => a.id === String(req.params.id));
      if (!target) {
        res.status(404).json({ error: 'Assignment not found' });
        return;
      }
      const submissions = target.submissions.map((sub) =>
        sub.studentEmail.toLowerCase() === parsed.data.studentEmail.toLowerCase()
          ? {
              ...sub,
              status: 'Graded' as const,
              score: parsed.data.score,
              feedback: parsed.data.feedback?.trim() || '',
            }
          : sub
      );
      const updated = await db.updateAssignment(target.id, { submissions });
      res.json({ assignment: updated });
    }
  );

  // Admin Dashboard CRUD APIs
  app.get(
    '/api/admin/overview',
    requireAuth,
    requireRole('admin'),
    async (_req, res) => {
      const [
        users,
        departments,
        faculty,
        events,
        placements,
        notifications,
        inquiries,
        fees,
      ] = await Promise.all([
        db.listUsers(),
        db.listDepartments(),
        db.listFaculty(),
        db.listEvents(),
        db.listPlacements(),
        db.listNotifications(),
        db.listInquiries(),
        db.listFees(),
      ]);

      res.json({
        databaseMode: getDatabaseMode(),
        users: users.map(sanitizeUser),
        departments,
        faculty,
        events,
        placements,
        notifications,
        inquiries,
        fees,
      });
    }
  );

  app.post(
    '/api/admin/departments',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      const schema = z.object({
        code: z.string().min(2).max(12),
        name: z.string().min(3).max(120),
        shortDescription: z.string().min(8).max(400),
        hodName: z.string().min(2).max(100),
        intakeLabel: z.string().min(2).max(120),
        labs: z.array(z.string()).default([]),
        focusAreas: z.array(z.string()).default([]),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: getValidationError(parsed.error) });
        return;
      }
      const created = await db.createDepartment({
        id: `dept-${Date.now()}`,
        ...parsed.data,
        code: parsed.data.code.toUpperCase(),
        isSample: true,
      });
      res.status(201).json({ department: created });
    }
  );

  app.delete(
    '/api/admin/departments/:id',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      const deleted = await db.deleteDepartment(String(req.params.id));
      if (!deleted) {
        res.status(404).json({ error: 'Department not found' });
        return;
      }
      res.json({ ok: true });
    }
  );

  app.post(
    '/api/admin/faculty',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      const schema = z.object({
        name: z.string().min(2).max(100),
        designation: z.string().min(2).max(80),
        department: z.string().min(2).max(80),
        email: z.string().email(),
        specialization: z.string().min(2).max(160),
        officeRoom: z.string().min(2).max(60),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: getValidationError(parsed.error) });
        return;
      }
      const created = await db.createFaculty({
        id: `fac-${Date.now()}`,
        ...parsed.data,
        isSample: true,
      });
      res.status(201).json({ faculty: created });
    }
  );

  app.delete(
    '/api/admin/faculty/:id',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      const deleted = await db.deleteFaculty(String(req.params.id));
      if (!deleted) {
        res.status(404).json({ error: 'Faculty record not found' });
        return;
      }
      res.json({ ok: true });
    }
  );

  app.post(
    '/api/admin/events',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      const schema = z.object({
        title: z.string().min(3).max(150),
        category: z.enum(['Academic', 'Technical', 'Cultural', 'Placement', 'Sports']),
        date: z.string().min(4).max(30),
        time: z.string().min(2).max(50),
        venue: z.string().min(2).max(120),
        department: z.string().min(2).max(100),
        summary: z.string().min(6).max(600),
        registrationOpen: z.boolean().default(true),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: getValidationError(parsed.error) });
        return;
      }
      const created = await db.createEvent({
        id: `evt-${Date.now()}`,
        ...parsed.data,
        isSample: true,
      });
      res.status(201).json({ event: created });
    }
  );

  app.delete(
    '/api/admin/events/:id',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      const deleted = await db.deleteEvent(String(req.params.id));
      if (!deleted) {
        res.status(404).json({ error: 'Event not found' });
        return;
      }
      res.json({ ok: true });
    }
  );

  app.post(
    '/api/admin/placements',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      const schema = z.object({
        company: z.string().min(2).max(120),
        role: z.string().min(2).max(120),
        driveDate: z.string().min(4).max(30),
        eligibleBranches: z.array(z.string()).min(1),
        status: z.enum(['Upcoming', 'Ongoing', 'Sample Archive']),
        packageNote: z.string().min(3).max(200),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: getValidationError(parsed.error) });
        return;
      }
      const created = await db.createPlacement({
        id: `plc-${Date.now()}`,
        ...parsed.data,
        isSample: true,
      });
      res.status(201).json({ placement: created });
    }
  );

  app.delete(
    '/api/admin/placements/:id',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      const deleted = await db.deletePlacement(String(req.params.id));
      if (!deleted) {
        res.status(404).json({ error: 'Placement drive not found' });
        return;
      }
      res.json({ ok: true });
    }
  );

  app.post(
    '/api/admin/notifications',
    requireAuth,
    requireRole('admin', 'faculty'),
    async (req, res) => {
      const schema = z.object({
        title: z.string().min(3).max(120),
        message: z.string().min(5).max(600),
        targetRole: z.enum(['all', 'student', 'faculty', 'admin']),
        category: z.enum(['Academic', 'Exam', 'Campus', 'Fee', 'Placement']),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: getValidationError(parsed.error) });
        return;
      }
      const created = await db.createNotification({
        id: `notif-${Date.now()}`,
        ...parsed.data,
        createdAt: new Date().toISOString(),
        readBy: [],
        isSample: false,
      });
      res.status(201).json({ notification: created });
    }
  );

  app.delete(
    '/api/admin/users/:id',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      const deleted = await db.deleteUser(String(req.params.id));
      if (!deleted) {
        res.status(404).json({ error: 'User not found' });
        return;
      }
      res.json({ ok: true });
    }
  );

  app.patch(
    '/api/admin/inquiries/:id',
    requireAuth,
    requireRole('admin'),
    async (req, res) => {
      const schema = z.object({ status: z.enum(['New', 'Reviewed']) });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: getValidationError(parsed.error) });
        return;
      }
      const updated = await db.updateInquiryStatus(
        String(req.params.id),
        parsed.data.status
      );
      if (!updated) {
        res.status(404).json({ error: 'Inquiry not found' });
        return;
      }
      res.json({ inquiry: updated });
    }
  );

  // Gemini Institutional Assistant
  app.post('/api/assistant/chat', async (req, res) => {
    const schema = z.object({
      message: z.string().min(2).max(1200),
      history: z
        .array(
          z.object({
            role: z.enum(['user', 'assistant']),
            content: z.string().max(2000),
          })
        )
        .max(12)
        .optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: getValidationError(parsed.error) });
      return;
    }

    try {
      const result = await askCampusAssistant(
        parsed.data.message,
        parsed.data.history ?? []
      );
      res.json(result);
    } catch (err: unknown) {
      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 500;
      const message =
        err instanceof Error ? err.message : 'Unable to reach Gemini assistant.';
      res.status(status).json({ error: message });
    }
  });

  // Global API error handler
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('API Error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unexpected server error',
    });
  });

  // Frontend Vite middleware (dev) or static dist (prod)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `PVPSIT College Connection running on http://0.0.0.0:${PORT} (DB mode: ${getDatabaseMode()})`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
