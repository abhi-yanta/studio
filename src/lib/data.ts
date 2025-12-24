export type Student = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
};

export type Teacher = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
};

export type Class = {
  id: string;
  name:string;
  teacher: string;
  studentIds: string[];
  schedule: string;
};

export type AttendanceRecord = {
  classId: string;
  studentId: string;
  date: string;
  status: "Present" | "Absent";
};

export const MOCK_STUDENTS: Student[] = [
  { id: "s1", name: "Alice Johnson", email: "alice@example.com", avatarUrl: "https://picsum.photos/seed/s1/100/100" },
  { id: "s2", name: "Bob Williams", email: "bob@example.com", avatarUrl: "https://picsum.photos/seed/s2/100/100" },
  { id: "s3", name: "Charlie Brown", email: "charlie@example.com", avatarUrl: "https://picsum.photos/seed/s3/100/100" },
  { id: "s4", name: "Diana Miller", email: "diana@example.com", avatarUrl: "https://picsum.photos/seed/s4/100/100" },
  { id: "s5", name: "Ethan Garcia", email: "ethan@example.com", avatarUrl: "https://picsum.photos/seed/s5/100/100" },
];

export const MOCK_TEACHER: Teacher = {
  id: "t1",
  name: "Dr. Evelyn Reed",
  email: "e.reed@university.edu",
  avatarUrl: "https://picsum.photos/seed/t1/100/100",
};

export const MOCK_CLASSES: Class[] = [
  {
    id: "c1",
    name: "Quantum Physics II",
    teacher: "Dr. Evelyn Reed",
    studentIds: ["s1", "s2", "s3", "s4", "s5"],
    schedule: "Mon, Wed 10:00 AM",
  },
  {
    id: "c2",
    name: "Advanced Organic Chemistry",
    teacher: "Dr. Evelyn Reed",
    studentIds: ["s1", "s3", "s5"],
    schedule: "Tue, Thu 2:00 PM",
  },
  {
    id: "c3",
    name: "Literary Theory",
    teacher: "Dr. Alan Grant",
    studentIds: ["s1", "s2", "s4"],
    schedule: "Fri 1:00 PM",
  },
];

export const MOCK_ATTENDANCE: AttendanceRecord[] = [
  { classId: "c1", studentId: "s1", date: "2024-05-20", status: "Present" },
  { classId: "c1", studentId: "s1", date: "2024-05-22", status: "Present" },
  { classId: "c2", studentId: "s1", date: "2024-05-21", status: "Absent" },
  { classId: "c3", studentId: "s1", date: "2024-05-24", status: "Present" },
  { classId: "c1", studentId: "s1", date: "2024-05-13", status: "Present" },
  { classId: "c1", studentId: "s1", date: "2024-05-15", status: "Present" },
  { classId: "c2", studentId: "s1", date: "2024-05-14", status: "Present" },
];
