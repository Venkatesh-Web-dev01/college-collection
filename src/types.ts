export type UserRole = 'student' | 'faculty' | 'admin';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  rollNumber?: string;
  employeeId?: string;
  semester?: number;
  section?: string;
  designation?: string;
  isSample?: boolean;
  createdAt: string;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  shortDescription: string;
  hodName: string;
  intakeLabel: string;
  labs: string[];
  focusAreas: string[];
  isSample: boolean;
}

export interface FacultyMember {
  id: string;
  name: string;
  designation: string;
  department: string;
  email: string;
  specialization: string;
  officeRoom: string;
  isSample: boolean;
}

export interface StudentAttendance {
  id: string;
  studentEmail: string;
  rollNumber: string;
  courseCode: string;
  courseName: string;
  totalClasses: number;
  attendedClasses: number;
  lastUpdated: string;
  updatedBy: string;
  isSample: boolean;
}

export interface StudentResult {
  id: string;
  studentEmail: string;
  rollNumber: string;
  semester: number;
  courseCode: string;
  courseName: string;
  credits: number;
  internalMarks: number;
  externalMarks: number;
  totalMarks: number;
  grade: string;
  gradePoints: number;
  publishedAt: string;
  isSample: boolean;
}

export interface TimetableSlot {
  id: string;
  department: string;
  semester: number;
  section: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  timeSlot: string;
  courseCode: string;
  courseName: string;
  facultyName: string;
  room: string;
  isSample: boolean;
}

export interface AssignmentSubmission {
  studentEmail: string;
  studentName: string;
  rollNumber?: string;
  submittedAt: string;
  note: string;
  status: 'Submitted' | 'Graded';
  score?: number;
  feedback?: string;
}

export interface Assignment {
  id: string;
  title: string;
  courseCode: string;
  courseName: string;
  department: string;
  semester: number;
  dueDate: string;
  description: string;
  maxMarks: number;
  facultyEmail: string;
  facultyName: string;
  createdAt: string;
  submissions: AssignmentSubmission[];
  isSample: boolean;
}

export interface FeeRecord {
  id: string;
  studentEmail: string;
  rollNumber: string;
  academicYear: string;
  semesterLabel: string;
  category: string;
  amountInr: number;
  paidAmountInr: number;
  dueDate: string;
  status: 'Paid' | 'Pending' | 'Partial';
  receiptRef?: string;
  isSample: boolean;
}

export interface CampusEvent {
  id: string;
  title: string;
  category: 'Academic' | 'Technical' | 'Cultural' | 'Placement' | 'Sports';
  date: string;
  time: string;
  venue: string;
  department: string;
  summary: string;
  registrationOpen: boolean;
  isSample: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  targetRole: 'all' | 'student' | 'faculty' | 'admin';
  targetEmail?: string;
  category: 'Academic' | 'Exam' | 'Campus' | 'Fee' | 'Placement';
  createdAt: string;
  readBy: string[];
  isSample: boolean;
}

export interface PlacementDrive {
  id: string;
  company: string;
  role: string;
  driveDate: string;
  eligibleBranches: string[];
  status: 'Upcoming' | 'Ongoing' | 'Sample Archive';
  packageNote: string;
  isSample: boolean;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
  createdAt: string;
  status: 'New' | 'Reviewed';
}

export interface AuthStatusInfo {
  adminConfiguredViaEnv: boolean;
  adminClaimed: boolean;
  databaseMode: 'mongodb' | 'local-sample-store';
  unclaimedProfiles: Array<{
    email: string;
    name: string;
    role: UserRole;
    department: string;
  }>;
}
