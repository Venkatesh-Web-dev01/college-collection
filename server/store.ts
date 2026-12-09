import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import type {
  Assignment,
  CampusEvent,
  ContactInquiry,
  Department,
  FacultyMember,
  FeeRecord,
  NotificationItem,
  PlacementDrive,
  StudentAttendance,
  StudentResult,
  TimetableSlot,
} from '../src/types';
import {
  AssignmentModel,
  AttendanceModel,
  ContactInquiryModel,
  DepartmentModel,
  EventModel,
  FacultyModel,
  FeeModel,
  NotificationModel,
  PlacementModel,
  ResultModel,
  SystemConfigModel,
  TimetableModel,
  UserModel,
} from './models';
import {
  SEED_ASSIGNMENTS,
  SEED_ATTENDANCE,
  SEED_DEPARTMENTS,
  SEED_EVENTS,
  SEED_FACULTY,
  SEED_FEES,
  SEED_NOTIFICATIONS,
  SEED_PLACEMENTS,
  SEED_RESULTS,
  SEED_TIMETABLE,
  SEED_USERS,
  type SeedUser,
} from './seedData';

interface LocalStoreShape {
  users: SeedUser[];
  departments: Department[];
  faculty: FacultyMember[];
  attendance: StudentAttendance[];
  results: StudentResult[];
  timetable: TimetableSlot[];
  assignments: Assignment[];
  fees: FeeRecord[];
  events: CampusEvent[];
  notifications: NotificationItem[];
  placements: PlacementDrive[];
  inquiries: ContactInquiry[];
  systemConfig: Record<string, string>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'pvpsit_store.json');

let databaseMode: 'mongodb' | 'local-sample-store' = 'local-sample-store';
let localStore: LocalStoreShape | null = null;

function createInitialStore(): LocalStoreShape {
  return {
    users: structuredClone(SEED_USERS),
    departments: structuredClone(SEED_DEPARTMENTS),
    faculty: structuredClone(SEED_FACULTY),
    attendance: structuredClone(SEED_ATTENDANCE),
    results: structuredClone(SEED_RESULTS),
    timetable: structuredClone(SEED_TIMETABLE),
    assignments: structuredClone(SEED_ASSIGNMENTS),
    fees: structuredClone(SEED_FEES),
    events: structuredClone(SEED_EVENTS),
    notifications: structuredClone(SEED_NOTIFICATIONS),
    placements: structuredClone(SEED_PLACEMENTS),
    inquiries: [],
    systemConfig: {},
  };
}

function loadLocalStore(): LocalStoreShape {
  if (localStore) return localStore;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      localStore = JSON.parse(raw) as LocalStoreShape;
      return localStore;
    }
  } catch {
    // Recreate clean store if file is unreadable
  }
  localStore = createInitialStore();
  saveLocalStore(localStore);
  return localStore;
}

function saveLocalStore(store: LocalStoreShape): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch {
    // Non-fatal in read-only environments; keeps in-memory state
  }
}

async function seedMongoIfEmpty(): Promise<void> {
  if ((await UserModel.countDocuments()) === 0) {
    await UserModel.insertMany(SEED_USERS);
  }
  if ((await DepartmentModel.countDocuments()) === 0) {
    await DepartmentModel.insertMany(SEED_DEPARTMENTS);
  }
  if ((await FacultyModel.countDocuments()) === 0) {
    await FacultyModel.insertMany(SEED_FACULTY);
  }
  if ((await AttendanceModel.countDocuments()) === 0) {
    await AttendanceModel.insertMany(SEED_ATTENDANCE);
  }
  if ((await ResultModel.countDocuments()) === 0) {
    await ResultModel.insertMany(SEED_RESULTS);
  }
  if ((await TimetableModel.countDocuments()) === 0) {
    await TimetableModel.insertMany(SEED_TIMETABLE);
  }
  if ((await AssignmentModel.countDocuments()) === 0) {
    await AssignmentModel.insertMany(SEED_ASSIGNMENTS);
  }
  if ((await FeeModel.countDocuments()) === 0) {
    await FeeModel.insertMany(SEED_FEES);
  }
  if ((await EventModel.countDocuments()) === 0) {
    await EventModel.insertMany(SEED_EVENTS);
  }
  if ((await NotificationModel.countDocuments()) === 0) {
    await NotificationModel.insertMany(SEED_NOTIFICATIONS);
  }
  if ((await PlacementModel.countDocuments()) === 0) {
    await PlacementModel.insertMany(SEED_PLACEMENTS);
  }
}

export async function initDatabase(): Promise<void> {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      databaseMode = 'mongodb';
      await seedMongoIfEmpty();
      return;
    } catch (err) {
      console.warn(
        'MongoDB connection failed, falling back to local persistent store:',
        err instanceof Error ? err.message : err
      );
    }
  }
  databaseMode = 'local-sample-store';
  loadLocalStore();
}

export function getDatabaseMode(): 'mongodb' | 'local-sample-store' {
  return databaseMode;
}

function stripMongoId<T>(doc: unknown): T {
  if (!doc || typeof doc !== 'object') return doc as T;
  const obj = { ...(doc as Record<string, unknown>) };
  delete obj._id;
  return obj as T;
}

export const db = {
  // System Config
  async getConfig(key: string): Promise<string | null> {
    if (databaseMode === 'mongodb') {
      const doc = (await SystemConfigModel.findOne({ key }).lean()) as unknown as {
        value?: string;
      } | null;
      return doc?.value ? String(doc.value) : null;
    }
    return loadLocalStore().systemConfig[key] ?? null;
  },

  async setConfig(key: string, value: string): Promise<void> {
    if (databaseMode === 'mongodb') {
      await SystemConfigModel.findOneAndUpdate(
        { key },
        { key, value },
        { upsert: true, new: true }
      );
      return;
    }
    const store = loadLocalStore();
    store.systemConfig[key] = value;
    saveLocalStore(store);
  },

  // Users
  async listUsers(): Promise<SeedUser[]> {
    if (databaseMode === 'mongodb') {
      const docs = await UserModel.find().lean();
      return docs.map((d) => stripMongoId<SeedUser>(d));
    }
    return loadLocalStore().users;
  },

  async findUserByEmail(email: string): Promise<SeedUser | null> {
    const normalized = email.trim().toLowerCase();
    if (databaseMode === 'mongodb') {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return doc ? stripMongoId<SeedUser>(doc) : null;
    }
    return (
      loadLocalStore().users.find((u) => u.email.toLowerCase() === normalized) ?? null
    );
  },

  async createUser(user: SeedUser): Promise<SeedUser> {
    if (databaseMode === 'mongodb') {
      const created = await UserModel.create({
        ...user,
        email: user.email.toLowerCase(),
      });
      return stripMongoId<SeedUser>(created.toObject());
    }
    const store = loadLocalStore();
    store.users.push({ ...user, email: user.email.toLowerCase() });
    saveLocalStore(store);
    return user;
  },

  async updateUser(id: string, patch: Partial<SeedUser>): Promise<SeedUser | null> {
    if (databaseMode === 'mongodb') {
      const updated = await UserModel.findOneAndUpdate({ id }, patch, { new: true }).lean();
      return updated ? stripMongoId<SeedUser>(updated) : null;
    }
    const store = loadLocalStore();
    const idx = store.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    store.users[idx] = { ...store.users[idx], ...patch };
    saveLocalStore(store);
    return store.users[idx];
  },

  async deleteUser(id: string): Promise<boolean> {
    if (databaseMode === 'mongodb') {
      const res = await UserModel.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const store = loadLocalStore();
    const before = store.users.length;
    store.users = store.users.filter((u) => u.id !== id);
    saveLocalStore(store);
    return store.users.length < before;
  },

  // Departments
  async listDepartments(): Promise<Department[]> {
    if (databaseMode === 'mongodb') {
      const docs = await DepartmentModel.find().lean();
      return docs.map((d) => stripMongoId<Department>(d));
    }
    return loadLocalStore().departments;
  },

  async createDepartment(item: Department): Promise<Department> {
    if (databaseMode === 'mongodb') {
      const doc = await DepartmentModel.create(item);
      return stripMongoId<Department>(doc.toObject());
    }
    const store = loadLocalStore();
    store.departments.push(item);
    saveLocalStore(store);
    return item;
  },

  async updateDepartment(id: string, patch: Partial<Department>): Promise<Department | null> {
    if (databaseMode === 'mongodb') {
      const doc = await DepartmentModel.findOneAndUpdate({ id }, patch, { new: true }).lean();
      return doc ? stripMongoId<Department>(doc) : null;
    }
    const store = loadLocalStore();
    const idx = store.departments.findIndex((d) => d.id === id);
    if (idx === -1) return null;
    store.departments[idx] = { ...store.departments[idx], ...patch };
    saveLocalStore(store);
    return store.departments[idx];
  },

  async deleteDepartment(id: string): Promise<boolean> {
    if (databaseMode === 'mongodb') {
      const res = await DepartmentModel.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const store = loadLocalStore();
    const before = store.departments.length;
    store.departments = store.departments.filter((d) => d.id !== id);
    saveLocalStore(store);
    return store.departments.length < before;
  },

  // Faculty
  async listFaculty(): Promise<FacultyMember[]> {
    if (databaseMode === 'mongodb') {
      const docs = await FacultyModel.find().lean();
      return docs.map((d) => stripMongoId<FacultyMember>(d));
    }
    return loadLocalStore().faculty;
  },

  async createFaculty(item: FacultyMember): Promise<FacultyMember> {
    if (databaseMode === 'mongodb') {
      const doc = await FacultyModel.create(item);
      return stripMongoId<FacultyMember>(doc.toObject());
    }
    const store = loadLocalStore();
    store.faculty.push(item);
    saveLocalStore(store);
    return item;
  },

  async deleteFaculty(id: string): Promise<boolean> {
    if (databaseMode === 'mongodb') {
      const res = await FacultyModel.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const store = loadLocalStore();
    const before = store.faculty.length;
    store.faculty = store.faculty.filter((f) => f.id !== id);
    saveLocalStore(store);
    return store.faculty.length < before;
  },

  // Attendance
  async listAttendance(studentEmail?: string): Promise<StudentAttendance[]> {
    const email = studentEmail?.toLowerCase();
    if (databaseMode === 'mongodb') {
      const docs = await AttendanceModel.find(email ? { studentEmail: email } : {}).lean();
      return docs.map((d) => stripMongoId<StudentAttendance>(d));
    }
    const all = loadLocalStore().attendance;
    return email ? all.filter((a) => a.studentEmail.toLowerCase() === email) : all;
  },

  async upsertAttendance(
    id: string | undefined,
    payload: Omit<StudentAttendance, 'id'>
  ): Promise<StudentAttendance> {
    if (id) {
      if (databaseMode === 'mongodb') {
        const updated = await AttendanceModel.findOneAndUpdate(
          { id },
          { ...payload, studentEmail: payload.studentEmail.toLowerCase() },
          { new: true }
        ).lean();
        if (updated) return stripMongoId<StudentAttendance>(updated);
      } else {
        const store = loadLocalStore();
        const idx = store.attendance.findIndex((a) => a.id === id);
        if (idx !== -1) {
          store.attendance[idx] = {
            ...store.attendance[idx],
            ...payload,
            studentEmail: payload.studentEmail.toLowerCase(),
          };
          saveLocalStore(store);
          return store.attendance[idx];
        }
      }
    }
    const created: StudentAttendance = {
      id: `att-${Date.now()}`,
      ...payload,
      studentEmail: payload.studentEmail.toLowerCase(),
    };
    if (databaseMode === 'mongodb') {
      const doc = await AttendanceModel.create(created);
      return stripMongoId<StudentAttendance>(doc.toObject());
    }
    const store = loadLocalStore();
    store.attendance.push(created);
    saveLocalStore(store);
    return created;
  },

  // Results
  async listResults(studentEmail?: string): Promise<StudentResult[]> {
    const email = studentEmail?.toLowerCase();
    if (databaseMode === 'mongodb') {
      const docs = await ResultModel.find(email ? { studentEmail: email } : {}).lean();
      return docs.map((d) => stripMongoId<StudentResult>(d));
    }
    const all = loadLocalStore().results;
    return email ? all.filter((r) => r.studentEmail.toLowerCase() === email) : all;
  },

  async createOrUpdateResult(
    id: string | undefined,
    payload: Omit<StudentResult, 'id'>
  ): Promise<StudentResult> {
    if (id) {
      if (databaseMode === 'mongodb') {
        const updated = await ResultModel.findOneAndUpdate(
          { id },
          { ...payload, studentEmail: payload.studentEmail.toLowerCase() },
          { new: true }
        ).lean();
        if (updated) return stripMongoId<StudentResult>(updated);
      } else {
        const store = loadLocalStore();
        const idx = store.results.findIndex((r) => r.id === id);
        if (idx !== -1) {
          store.results[idx] = {
            ...store.results[idx],
            ...payload,
            studentEmail: payload.studentEmail.toLowerCase(),
          };
          saveLocalStore(store);
          return store.results[idx];
        }
      }
    }
    const created: StudentResult = {
      id: `res-${Date.now()}`,
      ...payload,
      studentEmail: payload.studentEmail.toLowerCase(),
    };
    if (databaseMode === 'mongodb') {
      const doc = await ResultModel.create(created);
      return stripMongoId<StudentResult>(doc.toObject());
    }
    const store = loadLocalStore();
    store.results.push(created);
    saveLocalStore(store);
    return created;
  },

  // Timetable
  async listTimetable(department?: string): Promise<TimetableSlot[]> {
    if (databaseMode === 'mongodb') {
      const docs = await TimetableModel.find(department ? { department } : {}).lean();
      return docs.map((d) => stripMongoId<TimetableSlot>(d));
    }
    const all = loadLocalStore().timetable;
    return department ? all.filter((t) => t.department === department) : all;
  },

  // Assignments
  async listAssignments(): Promise<Assignment[]> {
    if (databaseMode === 'mongodb') {
      const docs = await AssignmentModel.find().lean();
      return docs.map((d) => stripMongoId<Assignment>(d));
    }
    return loadLocalStore().assignments;
  },

  async createAssignment(item: Assignment): Promise<Assignment> {
    if (databaseMode === 'mongodb') {
      const doc = await AssignmentModel.create(item);
      return stripMongoId<Assignment>(doc.toObject());
    }
    const store = loadLocalStore();
    store.assignments.unshift(item);
    saveLocalStore(store);
    return item;
  },

  async updateAssignment(id: string, patch: Partial<Assignment>): Promise<Assignment | null> {
    if (databaseMode === 'mongodb') {
      const doc = await AssignmentModel.findOneAndUpdate({ id }, patch, { new: true }).lean();
      return doc ? stripMongoId<Assignment>(doc) : null;
    }
    const store = loadLocalStore();
    const idx = store.assignments.findIndex((a) => a.id === id);
    if (idx === -1) return null;
    store.assignments[idx] = { ...store.assignments[idx], ...patch };
    saveLocalStore(store);
    return store.assignments[idx];
  },

  async deleteAssignment(id: string): Promise<boolean> {
    if (databaseMode === 'mongodb') {
      const res = await AssignmentModel.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const store = loadLocalStore();
    const before = store.assignments.length;
    store.assignments = store.assignments.filter((a) => a.id !== id);
    saveLocalStore(store);
    return store.assignments.length < before;
  },

  // Fees
  async listFees(studentEmail?: string): Promise<FeeRecord[]> {
    const email = studentEmail?.toLowerCase();
    if (databaseMode === 'mongodb') {
      const docs = await FeeModel.find(email ? { studentEmail: email } : {}).lean();
      return docs.map((d) => stripMongoId<FeeRecord>(d));
    }
    const all = loadLocalStore().fees;
    return email ? all.filter((f) => f.studentEmail.toLowerCase() === email) : all;
  },

  async updateFee(id: string, patch: Partial<FeeRecord>): Promise<FeeRecord | null> {
    if (databaseMode === 'mongodb') {
      const doc = await FeeModel.findOneAndUpdate({ id }, patch, { new: true }).lean();
      return doc ? stripMongoId<FeeRecord>(doc) : null;
    }
    const store = loadLocalStore();
    const idx = store.fees.findIndex((f) => f.id === id);
    if (idx === -1) return null;
    store.fees[idx] = { ...store.fees[idx], ...patch };
    saveLocalStore(store);
    return store.fees[idx];
  },

  // Events
  async listEvents(): Promise<CampusEvent[]> {
    if (databaseMode === 'mongodb') {
      const docs = await EventModel.find().lean();
      return docs.map((d) => stripMongoId<CampusEvent>(d));
    }
    return loadLocalStore().events;
  },

  async createEvent(item: CampusEvent): Promise<CampusEvent> {
    if (databaseMode === 'mongodb') {
      const doc = await EventModel.create(item);
      return stripMongoId<CampusEvent>(doc.toObject());
    }
    const store = loadLocalStore();
    store.events.unshift(item);
    saveLocalStore(store);
    return item;
  },

  async deleteEvent(id: string): Promise<boolean> {
    if (databaseMode === 'mongodb') {
      const res = await EventModel.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const store = loadLocalStore();
    const before = store.events.length;
    store.events = store.events.filter((e) => e.id !== id);
    saveLocalStore(store);
    return store.events.length < before;
  },

  // Notifications
  async listNotifications(role?: string, email?: string): Promise<NotificationItem[]> {
    const all =
      databaseMode === 'mongodb'
        ? (await NotificationModel.find().lean()).map((d) =>
            stripMongoId<NotificationItem>(d)
          )
        : loadLocalStore().notifications;

    if (!role) return all;
    return all.filter(
      (n) =>
        n.targetRole === 'all' ||
        n.targetRole === role ||
        (email && n.targetEmail?.toLowerCase() === email.toLowerCase())
    );
  },

  async createNotification(item: NotificationItem): Promise<NotificationItem> {
    if (databaseMode === 'mongodb') {
      const doc = await NotificationModel.create(item);
      return stripMongoId<NotificationItem>(doc.toObject());
    }
    const store = loadLocalStore();
    store.notifications.unshift(item);
    saveLocalStore(store);
    return item;
  },

  async markNotificationRead(id: string, email: string): Promise<NotificationItem | null> {
    const norm = email.toLowerCase();
    if (databaseMode === 'mongodb') {
      const doc = await NotificationModel.findOneAndUpdate(
        { id },
        { $addToSet: { readBy: norm } },
        { new: true }
      ).lean();
      return doc ? stripMongoId<NotificationItem>(doc) : null;
    }
    const store = loadLocalStore();
    const item = store.notifications.find((n) => n.id === id);
    if (!item) return null;
    if (!item.readBy.includes(norm)) item.readBy.push(norm);
    saveLocalStore(store);
    return item;
  },

  // Placements
  async listPlacements(): Promise<PlacementDrive[]> {
    if (databaseMode === 'mongodb') {
      const docs = await PlacementModel.find().lean();
      return docs.map((d) => stripMongoId<PlacementDrive>(d));
    }
    return loadLocalStore().placements;
  },

  async createPlacement(item: PlacementDrive): Promise<PlacementDrive> {
    if (databaseMode === 'mongodb') {
      const doc = await PlacementModel.create(item);
      return stripMongoId<PlacementDrive>(doc.toObject());
    }
    const store = loadLocalStore();
    store.placements.unshift(item);
    saveLocalStore(store);
    return item;
  },

  async deletePlacement(id: string): Promise<boolean> {
    if (databaseMode === 'mongodb') {
      const res = await PlacementModel.deleteOne({ id });
      return res.deletedCount > 0;
    }
    const store = loadLocalStore();
    const before = store.placements.length;
    store.placements = store.placements.filter((p) => p.id !== id);
    saveLocalStore(store);
    return store.placements.length < before;
  },

  // Contact Inquiries
  async listInquiries(): Promise<ContactInquiry[]> {
    if (databaseMode === 'mongodb') {
      const docs = await ContactInquiryModel.find().lean();
      return docs.map((d) => stripMongoId<ContactInquiry>(d));
    }
    return loadLocalStore().inquiries;
  },

  async createInquiry(item: ContactInquiry): Promise<ContactInquiry> {
    if (databaseMode === 'mongodb') {
      const doc = await ContactInquiryModel.create(item);
      return stripMongoId<ContactInquiry>(doc.toObject());
    }
    const store = loadLocalStore();
    store.inquiries.unshift(item);
    saveLocalStore(store);
    return item;
  },

  async updateInquiryStatus(
    id: string,
    status: 'New' | 'Reviewed'
  ): Promise<ContactInquiry | null> {
    if (databaseMode === 'mongodb') {
      const doc = await ContactInquiryModel.findOneAndUpdate(
        { id },
        { status },
        { new: true }
      ).lean();
      return doc ? stripMongoId<ContactInquiry>(doc) : null;
    }
    const store = loadLocalStore();
    const idx = store.inquiries.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    store.inquiries[idx].status = status;
    saveLocalStore(store);
    return store.inquiries[idx];
  },
};
