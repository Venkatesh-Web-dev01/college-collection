import mongoose, { Schema, type Model } from 'mongoose';

const UserSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    role: { type: String, enum: ['student', 'faculty', 'admin'], required: true },
    department: { type: String, required: true },
    rollNumber: String,
    employeeId: String,
    semester: Number,
    section: String,
    designation: String,
    passwordHash: { type: String, default: null },
    isSample: { type: Boolean, default: false },
    createdAt: { type: String, required: true },
  },
  { versionKey: false }
);

const DepartmentSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    code: { type: String, required: true },
    name: { type: String, required: true },
    shortDescription: { type: String, required: true },
    hodName: { type: String, required: true },
    intakeLabel: { type: String, required: true },
    labs: [String],
    focusAreas: [String],
    isSample: { type: Boolean, default: true },
  },
  { versionKey: false }
);

const FacultySchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    designation: { type: String, required: true },
    department: { type: String, required: true },
    email: { type: String, required: true },
    specialization: { type: String, required: true },
    officeRoom: { type: String, required: true },
    isSample: { type: Boolean, default: true },
  },
  { versionKey: false }
);

const AttendanceSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    studentEmail: { type: String, required: true, lowercase: true },
    rollNumber: { type: String, required: true },
    courseCode: { type: String, required: true },
    courseName: { type: String, required: true },
    totalClasses: { type: Number, required: true },
    attendedClasses: { type: Number, required: true },
    lastUpdated: { type: String, required: true },
    updatedBy: { type: String, required: true },
    isSample: { type: Boolean, default: true },
  },
  { versionKey: false }
);

const ResultSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    studentEmail: { type: String, required: true, lowercase: true },
    rollNumber: { type: String, required: true },
    semester: { type: Number, required: true },
    courseCode: { type: String, required: true },
    courseName: { type: String, required: true },
    credits: { type: Number, required: true },
    internalMarks: { type: Number, required: true },
    externalMarks: { type: Number, required: true },
    totalMarks: { type: Number, required: true },
    grade: { type: String, required: true },
    gradePoints: { type: Number, required: true },
    publishedAt: { type: String, required: true },
    isSample: { type: Boolean, default: true },
  },
  { versionKey: false }
);

const TimetableSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    department: { type: String, required: true },
    semester: { type: Number, required: true },
    section: { type: String, required: true },
    day: { type: String, required: true },
    timeSlot: { type: String, required: true },
    courseCode: { type: String, required: true },
    courseName: { type: String, required: true },
    facultyName: { type: String, required: true },
    room: { type: String, required: true },
    isSample: { type: Boolean, default: true },
  },
  { versionKey: false }
);

const AssignmentSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    courseCode: { type: String, required: true },
    courseName: { type: String, required: true },
    department: { type: String, required: true },
    semester: { type: Number, required: true },
    dueDate: { type: String, required: true },
    description: { type: String, required: true },
    maxMarks: { type: Number, required: true },
    facultyEmail: { type: String, required: true },
    facultyName: { type: String, required: true },
    createdAt: { type: String, required: true },
    submissions: [
      {
        studentEmail: String,
        studentName: String,
        rollNumber: String,
        submittedAt: String,
        note: String,
        status: String,
        score: Number,
        feedback: String,
      },
    ],
    isSample: { type: Boolean, default: true },
  },
  { versionKey: false }
);

const FeeSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    studentEmail: { type: String, required: true, lowercase: true },
    rollNumber: { type: String, required: true },
    academicYear: { type: String, required: true },
    semesterLabel: { type: String, required: true },
    category: { type: String, required: true },
    amountInr: { type: Number, required: true },
    paidAmountInr: { type: Number, required: true },
    dueDate: { type: String, required: true },
    status: { type: String, enum: ['Paid', 'Pending', 'Partial'], required: true },
    receiptRef: String,
    isSample: { type: Boolean, default: true },
  },
  { versionKey: false }
);

const EventSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    category: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    venue: { type: String, required: true },
    department: { type: String, required: true },
    summary: { type: String, required: true },
    registrationOpen: { type: Boolean, default: true },
    isSample: { type: Boolean, default: true },
  },
  { versionKey: false }
);

const NotificationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    targetRole: { type: String, required: true },
    targetEmail: String,
    category: { type: String, required: true },
    createdAt: { type: String, required: true },
    readBy: [String],
    isSample: { type: Boolean, default: true },
  },
  { versionKey: false }
);

const PlacementSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    company: { type: String, required: true },
    role: { type: String, required: true },
    driveDate: { type: String, required: true },
    eligibleBranches: [String],
    status: { type: String, required: true },
    packageNote: { type: String, required: true },
    isSample: { type: Boolean, default: true },
  },
  { versionKey: false }
);

const ContactInquirySchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    topic: { type: String, required: true },
    message: { type: String, required: true },
    createdAt: { type: String, required: true },
    status: { type: String, enum: ['New', 'Reviewed'], default: 'New' },
  },
  { versionKey: false }
);

const SystemConfigSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: String, required: true },
  },
  { versionKey: false }
);

function getModel<T>(name: string, schema: Schema): Model<T> {
  return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
}

export const UserModel = getModel('User', UserSchema);
export const DepartmentModel = getModel('Department', DepartmentSchema);
export const FacultyModel = getModel('FacultyMember', FacultySchema);
export const AttendanceModel = getModel('Attendance', AttendanceSchema);
export const ResultModel = getModel('Result', ResultSchema);
export const TimetableModel = getModel('Timetable', TimetableSchema);
export const AssignmentModel = getModel('Assignment', AssignmentSchema);
export const FeeModel = getModel('Fee', FeeSchema);
export const EventModel = getModel('CampusEvent', EventSchema);
export const NotificationModel = getModel('Notification', NotificationSchema);
export const PlacementModel = getModel('PlacementDrive', PlacementSchema);
export const ContactInquiryModel = getModel('ContactInquiry', ContactInquirySchema);
export const SystemConfigModel = getModel('SystemConfig', SystemConfigSchema);
