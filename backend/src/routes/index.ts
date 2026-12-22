import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors';
import { authenticate, handler, me, requireRole } from '../middleware/auth';
import { makeAdminService, ENTITIES, Entity } from '../services/admin';
import { makeAttendanceService } from '../services/attendance';
import { makeAuthService } from '../services/auth';
import { makeSessionService } from '../services/sessions';
import { makeStatsService } from '../services/stats';
import { Repository } from '../types';

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const schemas: Record<Entity, { create: z.ZodTypeAny; update: z.ZodTypeAny }> = (() => {
  const user = z.object({
    email: z.string().email(), fullName: z.string().min(2), role: z.enum(['ADMIN', 'TEACHER', 'STUDENT']),
    firstName: z.string().optional(), lastName: z.string().optional(), phone: z.string().nullable().optional(),
    groupId: z.string().nullable().optional(), password: z.string().min(8).optional(),
  });
  const group = z.object({ name: z.string().min(1), curatorId: z.string().nullable().optional() });
  const building = z.object({ name: z.string().min(1), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), radiusM: z.number().int().min(10).max(1000) });
  const room = z.object({ name: z.string().min(1), buildingId: z.string().min(1) });
  const lesson = z.object({ subjectId: z.string().min(1), groupId: z.string().min(1), teacherId: z.string().min(1), roomId: z.string().min(1), weekday: z.number().int().min(1).max(7), startTime: time, endTime: time });
  const pair = (s: z.ZodObject<z.ZodRawShape>) => ({ create: s, update: s.partial() });
  return { users: pair(user), groups: pair(group), subjects: pair(group), buildings: pair(building), rooms: pair(room), lessons: pair(lesson) };
})();

const filterSchema = z.object({
  sessionId: z.string().optional(), groupId: z.string().optional(), subjectId: z.string().optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
const attempts = new Map<string, { n: number; reset: number }>();

export function createRoutes(repo: Repository): Router {
  const auth = makeAuthService(repo);
  const sessions = makeSessionService(repo);
  const attendance = makeAttendanceService(repo, sessions);
  const stats = makeStatsService(repo);
  const admin = makeAdminService(repo);
  const r = Router();
  const authed = authenticate(auth);

  r.get('/health', handler(async () => { await repo.ping(); return { ok: true, time: new Date().toISOString() }; }));
  r.get('/auth/groups', handler(async () => auth.groups()));

  r.post('/auth/login', handler(async (req) => {
    const key = req.ip ?? 'ip';
    const a = attempts.get(key);
    if (a && a.reset > Date.now() && a.n >= 20) throw new AppError(429, 'TOO_MANY_ATTEMPTS');
    const body = z.object({ email: z.string().min(1), password: z.string().min(1) }).parse(req.body);
    try {
      const out = await auth.login(body.email, body.password);
      attempts.delete(key);
      return out;
    } catch (e) {
      const cur = a && a.reset > Date.now() ? a : { n: 0, reset: Date.now() + 60000 };
      attempts.set(key, { n: cur.n + 1, reset: cur.reset });
      throw e;
    }
  }));
  r.post('/auth/register', handler(async (req) => {
    const body = z.object({
      firstName: z.string().trim().min(1).max(80), lastName: z.string().trim().min(1).max(80),
      phone: z.string().trim().min(5).max(32), email: z.string().trim().email().max(254),
      password: z.string().min(8).max(128), groupId: z.string().nullable(),
    }).parse(req.body);
    return auth.register(body);
  }));
  r.get('/auth/me', authed, handler(async (req) => ({ user: await auth.profile(me(req)) })));

  // ── Справочники и CRUD администратора ───────────────────────────────
  r.get('/lookup', authed, requireRole('ADMIN', 'TEACHER'), handler(async (req) => admin.lookup(me(req))));
  r.get('/groups/curated', authed, requireRole('TEACHER'), handler(async (req) => {
    const teacher = me(req);
    const [groups, users] = await Promise.all([repo.groups.list(), repo.users.list()]);
    return groups.filter((g) => g.curatorId === teacher.id).map((g) => ({
      ...g,
      students: users.filter((u) => u.role === 'STUDENT' && u.groupId === g.id).map(({ id, firstName, lastName, fullName, email, phone }) => ({ id, firstName, lastName, fullName, email, phone })),
      candidates: users.filter((u) => u.role === 'STUDENT' && u.groupId == null).map(({ id, firstName, lastName, fullName, email, phone }) => ({ id, firstName, lastName, fullName, email, phone })),
    }));
  }));
  r.post('/groups/:id/students', authed, requireRole('TEACHER'), handler(async (req) => {
    const teacher = me(req);
    const group = await repo.groups.get(req.params.id);
    if (!group) throw new AppError(404, 'NOT_FOUND');
    if (group.curatorId !== teacher.id) throw new AppError(403, 'FORBIDDEN');
    const body = z.object({ studentId: z.string().min(1) }).parse(req.body);
    const student = await repo.users.get(body.studentId);
    if (!student || student.role !== 'STUDENT' || student.groupId) throw new AppError(400, 'STUDENT_NOT_AVAILABLE');
    const updated = await repo.users.update(student.id, { groupId: group.id });
    if (!updated) throw new AppError(404, 'NOT_FOUND');
    return { ok: true, studentId: updated.id, groupId: group.id };
  }));
  const entityOf = (p: string): Entity => {
    if (!(ENTITIES as readonly string[]).includes(p)) throw new AppError(404, 'NOT_FOUND');
    return p as Entity;
  };
  const adm = Router();
  adm.use(authed, requireRole('ADMIN'));
  adm.get('/teachers', handler(async () => (await admin.list('users')).filter((u) => u.role === 'TEACHER')));
  adm.post('/teachers', handler(async (req) => {
    const body = z.object({
      fullName: z.string().trim().min(2).max(160), email: z.string().trim().email().max(254),
      phone: z.string().trim().min(5).max(32), password: z.string().min(8).max(128),
    }).parse(req.body);
    return admin.create('users', { ...body, role: 'TEACHER', groupId: null });
  }));
  adm.put('/groups/:id/curator', handler(async (req) => {
    const body = z.object({ curatorId: z.string().nullable() }).parse(req.body);
    return admin.update('groups', req.params.id, body);
  }));
  adm.get('/:entity', handler(async (req) => admin.list(entityOf(req.params.entity))));
  adm.post('/:entity', handler(async (req) => { const e = entityOf(req.params.entity); return admin.create(e, schemas[e].create.parse(req.body)); }));
  adm.put('/:entity/:id', handler(async (req) => { const e = entityOf(req.params.entity); return admin.update(e, req.params.id, schemas[e].update.parse(req.body)); }));
  adm.delete('/:entity/:id', handler(async (req) => admin.remove(entityOf(req.params.entity), req.params.id, me(req).id)));
  r.use('/admin', adm);

  // ── Сессии отметки (преподаватель / администратор) ──────────────────
  const teach = requireRole('TEACHER', 'ADMIN');
  r.post('/sessions', authed, teach, handler(async (req) => {
    const body = z.object({
      lessonId: z.string().min(1), sessionType: z.enum(['LECTURE', 'PRACTICE', 'LABORATORY']).default('LECTURE'), roomId: z.string().optional(), durationMin: z.number().optional(),
      tokenWindowSec: z.number().optional(), radiusM: z.number().optional(), lateAfterMin: z.number().optional(),
    }).parse(req.body);
    return sessions.start(me(req), body);
  }));
  r.get('/sessions', authed, teach, handler(async (req) => sessions.list(me(req))));
  r.get('/sessions/:id', authed, teach, handler(async (req) => sessions.detail(me(req), req.params.id)));
  r.post('/sessions/:id/end', authed, teach, handler(async (req) => sessions.end(me(req), req.params.id)));
  r.post('/sessions/:id/manual', authed, teach, handler(async (req) => {
    const b = z.object({ studentId: z.string().min(1), status: z.enum(['PRESENT', 'LATE', 'ABSENT']) }).parse(req.body);
    return sessions.setManual(me(req), req.params.id, b.studentId, b.status);
  }));

  // ── Студент ─────────────────────────────────────────────────────────
  r.post('/attendance/mark', authed, requireRole('STUDENT'), handler(async (req) => {
    const b = z.object({
      token: z.string().min(5).max(200), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), accuracy: z.number().min(0).optional(),
    }).parse(req.body);
    return attendance.mark(me(req), b);
  }));
  r.get('/attendance/active', authed, requireRole('STUDENT'), handler(async (req) => attendance.active(me(req))));
  r.get('/attendance/me', authed, requireRole('STUDENT'), handler(async (req) => stats.me(me(req))));

  // ── Статистика и отчёты ─────────────────────────────────────────────
  r.get('/stats/overview', authed, teach, handler(async (req) => stats.overview(me(req), filterSchema.parse(req.query))));
  r.get('/reports/rows', authed, teach, handler(async (req) => stats.rows(me(req), filterSchema.parse(req.query))));
  return r;
}
