import crypto from 'crypto';
import { config } from '../config';
import { AppError } from '../lib/errors';
import { makeToken, rotatesInSec } from '../lib/qr';
import { AttSession, AttStatus, Repository, SessionType, User } from '../types';

export interface StartInput {
  lessonId: string; sessionType?: SessionType; roomId?: string; durationMin?: number; tokenWindowSec?: number; radiusM?: number; lateAfterMin?: number;
}

export function makeSessionService(repo: Repository) {
  async function describe(s: AttSession) {
    const lesson = await repo.lessons.get(s.lessonId);
    const [subject, group, room] = await Promise.all([
      lesson ? repo.subjects.get(lesson.subjectId) : null,
      lesson ? repo.groups.get(lesson.groupId) : null,
      repo.rooms.get(s.roomId),
    ]);
    const building = room ? await repo.buildings.get(room.buildingId) : null;
    return { lesson, subject, group, room, building };
  }

  /** Закрывает сессию и проставляет «Қатыспады» всем, кто не отметился. */
  async function close(s: AttSession, at = new Date()): Promise<AttSession> {
    if (s.status === 'CLOSED') return s;
    const endedAt = at > s.expiresAt ? s.expiresAt : at;
    const updated = (await repo.sessions.update(s.id, { status: 'CLOSED', endedAt })) ?? s;
    const lesson = await repo.lessons.get(s.lessonId);
    if (lesson) {
      const have = new Set((await repo.recordsBySession(s.id)).map((r) => r.studentId));
      const students = (await repo.users.list()).filter((u) => u.role === 'STUDENT' && u.groupId === lesson.groupId && !have.has(u.id));
      for (const u of students) {
        try {
          await repo.records.create({ sessionId: s.id, studentId: u.id, status: 'ABSENT', markedAt: endedAt, latitude: null, longitude: null, distanceM: null, manual: false });
        } catch { /* уже есть запись — пропускаем */ }
      }
    }
    return updated;
  }

  async function sweep() {
    const now = Date.now();
    for (const s of await repo.activeSessions()) if (now >= s.expiresAt.getTime()) await close(s);
  }

  function assertOwner(user: User, s: AttSession) {
    if (user.role === 'ADMIN') return;
    if (user.role !== 'TEACHER' || s.teacherId !== user.id) throw new AppError(403, 'FORBIDDEN');
  }

  const clamp = (v: number | undefined, d: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v ?? d)));

  async function load(id: string) {
    await sweep();
    const s = await repo.sessions.get(id);
    if (!s) throw new AppError(404, 'NOT_FOUND');
    return s;
  }

  return {
    describe, close, sweep,

    async start(user: User, input: StartInput) {
      await sweep();
      const lesson = await repo.lessons.get(input.lessonId);
      if (!lesson) throw new AppError(404, 'LESSON_NOT_FOUND');
      if (user.role === 'TEACHER' && lesson.teacherId !== user.id) {
        const group = await repo.groups.get(lesson.groupId);
        if (group?.curatorId !== user.id) throw new AppError(403, 'FORBIDDEN');
      }
      const clash = (await repo.activeSessions()).find((s) => s.lessonId === lesson.id);
      if (clash) throw new AppError(409, 'SESSION_ALREADY_ACTIVE', { sessionId: clash.id });
      const room = await repo.rooms.get(input.roomId || lesson.roomId);
      if (!room) throw new AppError(404, 'ROOM_NOT_FOUND');
      const building = await repo.buildings.get(room.buildingId);
      const d = config.defaults;
      const durationMin = clamp(input.durationMin, d.durationMin, 1, 120);
      const startedAt = new Date();
      const s = await repo.sessions.create({
        lessonId: lesson.id, sessionType: input.sessionType ?? 'LECTURE', teacherId: user.id, roomId: room.id, startedAt,
        expiresAt: new Date(startedAt.getTime() + durationMin * 60000), endedAt: null, durationMin,
        tokenWindowSec: clamp(input.tokenWindowSec, d.tokenWindowSec, 10, 60),
        radiusM: clamp(input.radiusM, building?.radiusM ?? d.radiusM, 10, 1000),
        lateAfterMin: clamp(input.lateAfterMin, d.lateAfterMin, 0, 120),
        secret: crypto.randomBytes(16).toString('hex'), status: 'ACTIVE',
      });
      return { id: s.id };
    },

    async detail(user: User, id: string) {
      const s = await load(id);
      assertOwner(user, s);
      const { lesson, subject, group, room, building } = await describe(s);
      const records = await repo.recordsBySession(s.id);
      const byStudent = new Map(records.map((r) => [r.studentId, r]));
      const students = (await repo.users.list())
        .filter((u) => u.role === 'STUDENT' && lesson && u.groupId === lesson.groupId)
        .sort((a, b) => a.fullName.localeCompare(b.fullName, 'kk'));
      const roster = students.map((u) => {
        const r = byStudent.get(u.id);
        return {
          studentId: u.id, fullName: u.fullName, recordId: r?.id ?? null, status: (r?.status ?? null) as AttStatus | null,
          markedAt: r?.markedAt ?? null, distanceM: r?.distanceM ?? null, manual: r?.manual ?? false,
        };
      });
      const count = (st: AttStatus) => roster.filter((x) => x.status === st).length;
      const now = Date.now();
      const live = s.status === 'ACTIVE' && now < s.expiresAt.getTime();
      return {
        id: s.id, status: s.status, startedAt: s.startedAt, expiresAt: s.expiresAt, endedAt: s.endedAt, sessionType: s.sessionType,
        durationMin: s.durationMin, tokenWindowSec: s.tokenWindowSec, radiusM: s.radiusM, lateAfterMin: s.lateAfterMin,
        subject: subject?.name ?? '', group: group?.name ?? '', room: room?.name ?? '',
        building: building ? { name: building.name, latitude: building.latitude, longitude: building.longitude } : null,
        token: live ? makeToken(s, now) : null,
        rotatesInSec: live ? rotatesInSec(s, now) : 0,
        expiresInSec: live ? Math.max(0, Math.ceil((s.expiresAt.getTime() - now) / 1000)) : 0,
        roster,
        counts: { present: count('PRESENT'), late: count('LATE'), absent: count('ABSENT'), pending: roster.filter((x) => !x.status).length },
      };
    },

    async end(user: User, id: string) {
      const s = await load(id);
      assertOwner(user, s);
      await close(s);
      return { ok: true };
    },

    async list(user: User) {
      await sweep();
      const all = (await repo.sessions.list()).filter((s) => user.role === 'ADMIN' || s.teacherId === user.id);
      all.sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
      const out = [];
      for (const s of all.slice(0, 200)) {
        const { subject, group, room } = await describe(s);
        const recs = await repo.recordsBySession(s.id);
        const n = (st: AttStatus) => recs.filter((r) => r.status === st).length;
        out.push({
        id: s.id, status: s.status, startedAt: s.startedAt, endedAt: s.endedAt, sessionType: s.sessionType, subject: subject?.name ?? '', group: group?.name ?? '',
          room: room?.name ?? '', present: n('PRESENT'), late: n('LATE'), absent: n('ABSENT'), total: recs.length,
        });
      }
      return out;
    },

    /** Ручная корректировка статуса преподавателем (создаёт запись, если студент ещё не отметился). */
    async setManual(user: User, id: string, studentId: string, status: AttStatus) {
      const s = await load(id);
      assertOwner(user, s);
      const lesson = await repo.lessons.get(s.lessonId);
      const student = await repo.users.get(studentId);
      if (!student || student.role !== 'STUDENT' || !lesson || student.groupId !== lesson.groupId) throw new AppError(400, 'NOT_IN_GROUP');
      const existing = await repo.findRecord(s.id, studentId);
      if (existing) await repo.records.update(existing.id, { status, manual: true });
      else await repo.records.create({ sessionId: s.id, studentId, status, markedAt: new Date(), latitude: null, longitude: null, distanceM: null, manual: true });
      return { ok: true };
    },
  };
}
export type SessionService = ReturnType<typeof makeSessionService>;
