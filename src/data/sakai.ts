export type SakaiStudent = {
  student_id: string;
  name: string;
  email: string | null;
};

export type SakaiCourse = {
  site_id: string;
  /** e.g. "DCIT 401" */
  code: string;
  /** e.g. "Software Engineering" */
  title: string;
  /** e.g. "First semester 2026/27" */
  term: string | null;
  current: boolean;
  url: string;
};

export type Deadline = {
  id: string;
  assignmentId: string | null;
  siteId: string;
  courseCode: string;
  courseTitle: string;
  title: string;
  kind: 'Assignment' | 'Quiz or exam';
  /** ISO timestamp of the due time. */
  dueAt: string;
  status: 'overdue' | 'upcoming' | 'submitted';
  /** Lecturer's instructions (HTML), cached for offline reading. */
  instructions: string | null;
  submittedAt: string | null;
  late: boolean;
  grade: string | null;
  maxPoints: string | null;
  url: string;
  /** Files the lecturer attached to the assignment (may be missing in older caches). */
  attachments?: Attachment[];
};

export type Attachment = {
  name: string;
  url: string;
  /** Bytes, when Sakai reports it. */
  size: number | null;
  /** MIME type, e.g. "application/pdf". */
  type: string | null;
};

export type Announcement = {
  id: string;
  courseCode: string;
  title: string;
  preview: string;
  body: string;
  time: string;
  postedAt: string | null;
  siteId: string;
  author: string | null;
};

export type SakaiSnapshot = {
  student: SakaiStudent;
  courses: SakaiCourse[];
  deadlines: Deadline[];
  announcements: Announcement[];
  syncedAt: string;
};
