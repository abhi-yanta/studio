export type Student = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  studentId: string;
};

export type Teacher = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  teacherId: string;
};

export type Class = {
  id: string;
  name:string;
  teacherId: string;
  studentIds: string[];
  schedule: string;
};

export type AttendanceRecord = {
  id?: string;
  classId: string;
  studentId: string;
  sessionId: string;
  scanTime: number; // timestamp
  status: "Present" | "Absent";
};

export type Session = {
    id: string;
    classId: string;
    teacherId: string;
    startTime: number;
    endTime: number | null;
    active: boolean;
};

export const MOCK_STUDENTS: Student[] = [
  { id: "s1", firstName: "Alice", lastName: "Johnson", email: "alice@example.com", studentId: "SID001" },
  { id: "s2", firstName: "Bob", lastName: "Williams", email: "bob@example.com", studentId: "SID002" },
  { id: "s3", firstName: "Charlie", lastName: "Brown", email: "charlie@example.com", studentId: "SID003" },
  { id: "s4", firstName: "Diana", lastName: "Miller", email: "diana@example.com", studentId: "SID004" },
  { id: "s5", firstName: "Ethan", lastName: "Garcia", email: "ethan@example.com", studentId: "SID005" },
];

export const MOCK_TEACHER: Teacher = {
  id: "t1",
  firstName: "Evelyn",
  lastName: "Reed",
  email: "e.reed@university.edu",
  teacherId: "TID001",
};

export const MOCK_CLASSES: Class[] = [
  {
    id: "c1",
    name: "Quantum Physics II",
    teacherId: "t1",
    studentIds: ["s1", "s2", "s3", "s4", "s5"],
    schedule: "Mon, Wed 10:00 AM",
  },
  {
    id: "c2",
    name: "Advanced Organic Chemistry",
    teacherId: "t1",
    studentIds: ["s1", "s3", "s5"],
    schedule: "Tue, Thu 2:00 PM",
  },
  {
    id: "c3",
    name: "Literary Theory",
    teacherId: "t2",
    studentIds: ["s1", "s2", "s4"],
    schedule: "Fri 1:00 PM",
  },
];

export const MOCK_ATTENDANCE: AttendanceRecord[] = [
  { id: 'att1', classId: "c1", studentId: "s1", sessionId: 'session1', scanTime: Date.now(), status: "Present" },
  { id: 'att2', classId: "c1", studentId: "s1", sessionId: 'session2', scanTime: Date.now() - 2 * 24 * 60 * 60 * 1000, status: "Present" },
  { id: 'att3', classId: "c2", studentId: "s1", sessionId: 'session3', scanTime: Date.now() - 1 * 24 * 60 * 60 * 1000, status: "Absent" },
  { id: 'att4', classId: "c3", studentId: "s1", sessionId: 'session4', scanTime: Date.now() - 3 * 24 * 60 * 60 * 1000, status: "Present" },
  { id: 'att5', classId: "c1", studentId: "s1", sessionId: 'session5', scanTime: Date.now() - 7 * 24 * 60 * 60 * 1000, status: "Present" },
  { id: 'att6', classId: "c1", studentId: "s1", sessionId: 'session6', scanTime: Date.now() - 6 * 24 * 60 * 60 * 1000, status: "Present" },
  { id: 'att7', classId: "c2", studentId: "s1", sessionId: 'session7', scanTime: Date.now() - 8 * 24 * 60 * 60 * 1000, status: "Present" },
];
