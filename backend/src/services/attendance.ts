import { config } from '../config';
import { AppError } from '../lib/errors';
import { haversine } from '../lib/geo';
import { checkToken, parseToken } from '../lib/qr';
import { Repository, User } from '../types';
import { SessionService } from './sessions';

export interface MarkInput { token: string; latitude: number; longitude: number; accuracy?: number }

export function makeAttendanceService(repo: Repository, sessions: SessionService) {
  return {
    async mark(student: User, input: MarkInput) {
      if (student.role !== 'STUDENT') throw new AppError(403, 'FORBIDDEN');
      const parsed = parseToken(input.token);
      if (!parsed) throw new AppError(400, 'QR_INVALID');
      await sessions.sweep();
      const session = await repo.sessions.get(parsed.sessionId);
      if (!session) throw new AppError(400, 'QR_INVALID');
      const check = checkToken(session, parsed);
      if (check === 'BAD_SIGNATURE') throw new AppError(400, 'QR_INVALID');
      if (session.status !== 'ACTIVE' || Date.now() >= session.expiresAt.getTime()) throw new AppError(410, 'SESSION_CLOSED');
      if (check === 'EXPIRED') throw new AppError(410, 'QR_EXPIRED');

      const lesson = await repo.lessons.get(session.lessonId);
      if (!lesson || lesson.groupId !== student.groupId) throw new AppError(403, 'NOT_IN_GROUP');
      if (await repo.findRecord(session.id, student.id)) throw new AppError(409, 'ALREADY_MARKED');

      if (input.accuracy !== undefined && input.accuracy > config.gpsMaxAccuracyM)
        throw new AppError(422, 'GPS_INACCURATE', { accuracyM: Math.round(input.accuracy), maxM: config.gpsMaxAccuracyM });
      const room = await repo.rooms.get(session.roomId);
      const building = room ? await repo.buildings.get(room.buildingId) : null;
      if (!building) throw new AppError(500, 'GEOZONE_MISSING');
      const distanceM = Math.round(haversine(input.latitude, input.longitude, building.latitude, building.longitude));
      if (distanceM > session.radiusM) throw new AppError(403, 'TOO_FAR', { distanceM, radiusM: session.radiusM });

      const now = new Date();
      const late = now.getTime() > session.startedAt.getTime() + session.lateAfterMin * 60000;
      try {
        const rec = await repo.records.create({
          sessionId: session.id, studentId: student.id, status: late ? 'LATE' : 'PRESENT', markedAt: now,
          latitude: input.latitude, longitude: input.longitude, distanceM, manual: false,
        });
        const subject = await repo.subjects.get(lesson.subjectId);
        return { status: rec.status, markedAt: rec.markedAt, distanceM, radiusM: session.radiusM, subject: subject?.name ?? '', sessionType: session.sessionType, room: room?.name ?? '' };
      } catch {
        throw new AppError(409, 'ALREADY_MARKED'); // нарушение уникальности (sessionId, studentId)
      }
    },

    /** Активные занятия группы студента — для предпросмотра расстояния до геозоны (токен не раскрывается). */
    async active(student: User) {
      await sessions.sweep();
      const out = [];
      for (const s of await repo.activeSessions()) {
        const d = await sessions.describe(s);
        if (!d.lesson || d.lesson.groupId !== student.groupId || !d.building) continue;
        out.push({
          sessionId: s.id, sessionType: s.sessionType, subject: d.subject?.name ?? '', room: d.room?.name ?? '', building: d.building.name,
          latitude: d.building.latitude, longitude: d.building.longitude, radiusM: s.radiusM, expiresAt: s.expiresAt,
          alreadyMarked: !!(await repo.findRecord(s.id, student.id)),
        });
      }
      return out;
    },
  };
}
