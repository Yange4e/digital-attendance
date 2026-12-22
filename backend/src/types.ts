export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT';
export type AttStatus = 'PRESENT' | 'LATE' | 'ABSENT';
export type SessionStatus = 'ACTIVE' | 'CLOSED';
export type SessionType = 'LECTURE' | 'PRACTICE' | 'LABORATORY';

export interface User { id: string; email: string; passwordHash: string; fullName: string; firstName: string; lastName: string; phone: string | null; role: Role; groupId: string | null }
export interface Group { id: string; name: string; curatorId: string | null }
export interface Subject { id: string; name: string }
/** Корпус с геозоной: центр (latitude/longitude) и допустимый радиус в метрах. */
export interface Building { id: string; name: string; latitude: number; longitude: number; radiusM: number }
export interface Room { id: string; name: string; buildingId: string }
/** Занятие (пара) в расписании. weekday: 1 = понедельник … 7 = воскресенье. */
export interface Lesson { id: string; subjectId: string; groupId: string; teacherId: string; roomId: string; weekday: number; startTime: string; endTime: string }
/** Запуск сессии отметки по занятию (активная QR-сессия). */
export interface AttSession {
  id: string; lessonId: string; sessionType: SessionType; teacherId: string; roomId: string;
  startedAt: Date; expiresAt: Date; endedAt: Date | null;
  durationMin: number; tokenWindowSec: number; radiusM: number; lateAfterMin: number;
  secret: string; status: SessionStatus;
}
export interface AttRecord {
  id: string; sessionId: string; studentId: string; status: AttStatus; markedAt: Date;
  latitude: number | null; longitude: number | null; distanceM: number | null; manual: boolean;
}

export interface Crud<T extends { id: string }> {
  list(): Promise<T[]>;
  get(id: string): Promise<T | null>;
  create(data: Omit<T, 'id'>): Promise<T>;
  update(id: string, data: Partial<Omit<T, 'id'>>): Promise<T | null>;
  remove(id: string): Promise<boolean>;
}

/** Единая точка доступа к данным. Реализации: memory (без БД) и prisma (PostgreSQL). */
export interface Repository {
  users: Crud<User>;
  groups: Crud<Group>;
  subjects: Crud<Subject>;
  buildings: Crud<Building>;
  rooms: Crud<Room>;
  lessons: Crud<Lesson>;
  sessions: Crud<AttSession>;
  records: Crud<AttRecord>;
  findUserByEmail(email: string): Promise<User | null>;
  activeSessions(): Promise<AttSession[]>;
  recordsBySession(sessionId: string): Promise<AttRecord[]>;
  findRecord(sessionId: string, studentId: string): Promise<AttRecord | null>;
  ping(): Promise<void>;
}
