export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT';
export type AttStatus = 'PRESENT' | 'LATE' | 'ABSENT';
export type SessionType = 'LECTURE' | 'PRACTICE' | 'LABORATORY';

export interface User { id: string; email: string; fullName: string; firstName: string; lastName: string; phone: string | null; role: Role; groupId: string | null; groupName: string | null }
export interface Group { id: string; name: string; curatorId: string | null }
export interface Subject { id: string; name: string }
export interface Building { id: string; name: string; latitude: number; longitude: number; radiusM: number }
export interface Room { id: string; name: string; buildingId: string }
export interface LessonView {
  id: string; subjectId: string; groupId: string; teacherId: string; roomId: string; weekday: number; startTime: string; endTime: string;
  subject: string; group: string; room: string; building: string; teacher: string;
}
export interface Lookup { groups: Group[]; subjects: Subject[]; buildings: Building[]; rooms: Room[]; lessons: LessonView[]; teachers: { id: string; fullName: string }[] }

export interface RosterItem {
  studentId: string; fullName: string; recordId: string | null; status: AttStatus | null; markedAt: string | null; distanceM: number | null; manual: boolean;
}
export interface SessionDetail {
  id: string; status: 'ACTIVE' | 'CLOSED'; startedAt: string; expiresAt: string; endedAt: string | null;
  durationMin: number; tokenWindowSec: number; radiusM: number; lateAfterMin: number;
  sessionType: SessionType;
  subject: string; group: string; room: string; building: { name: string; latitude: number; longitude: number } | null;
  token: string | null; rotatesInSec: number; expiresInSec: number; roster: RosterItem[];
  counts: { present: number; late: number; absent: number; pending: number };
}
export interface SessionSummary {
  id: string; status: 'ACTIVE' | 'CLOSED'; startedAt: string; endedAt: string | null; subject: string; group: string; room: string;
  sessionType: SessionType;
  present: number; late: number; absent: number; total: number;
}
export interface Totals { present: number; late: number; absent: number; total: number; percent: number }
export interface Overview {
  totals: Totals;
  byDay: Array<Totals & { date: string }>;
  byWeek: Array<Totals & { date: string }>;
  byGroup: Array<Totals & { groupId: string; name: string }>;
  bySubject: Array<Totals & { subjectId: string; name: string }>;
  bySessionType: Array<Totals & { sessionType: SessionType }>;
  risk: Array<Totals & { studentId: string; fullName: string; group: string }>;
}
export interface Row {
  date: string; time: string; sessionId: string; groupId: string; group: string; subjectId: string; subject: string; sessionType: SessionType;
  studentId: string; student: string; status: AttStatus; markedAt: string; distanceM: number | null; manual: boolean;
}
export interface ActiveClass {
  sessionId: string; subject: string; sessionType: SessionType; room: string; building: string; latitude: number; longitude: number; radiusM: number; expiresAt: string; alreadyMarked: boolean;
}
export interface MyStats {
  overall: Totals;
  perSubject: Array<Totals & { subjectId: string; name: string }>;
  history: Array<{ date: string; time: string; subject: string; sessionType: SessionType; status: AttStatus; markedAt: string; distanceM: number | null }>;
}
export interface MarkResult { status: AttStatus; markedAt: string; distanceM: number; radiusM: number; subject: string; sessionType: SessionType; room: string }
