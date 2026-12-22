import { AppError } from '../lib/errors';
import { localDate, localTime, mondayOf } from '../lib/time';
import { AttStatus, Repository, User } from '../types';

export interface ReportFilter { sessionId?: string; groupId?: string; subjectId?: string; from?: string; to?: string }
export interface Row {
  date: string; time: string; sessionId: string; groupId: string; group: string; subjectId: string; subject: string;
  sessionType: string; studentId: string; student: string; status: AttStatus; markedAt: string; distanceM: number | null; manual: boolean;
}

const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : 0);
function totals(rs: Row[]) {
  const present = rs.filter((r) => r.status === 'PRESENT').length;
  const late = rs.filter((r) => r.status === 'LATE').length;
  const absent = rs.filter((r) => r.status === 'ABSENT').length;
  return { present, late, absent, total: rs.length, percent: pct(present + late, rs.length) };
}
function groupBy<T>(items: T[], key: (x: T) => string) {
  const m = new Map<string, T[]>();
  for (const i of items) { const k = key(i); (m.get(k) ?? m.set(k, []).get(k)!).push(i); }
  return m;
}

export function makeStatsService(repo: Repository) {
  /** Плоский набор записей посещаемости в пределах прав роли. На нём строятся дашборды, отчёты и экспорт. */
  async function rows(user: User, f: ReportFilter = {}): Promise<Row[]> {
    const [sessions, lessons, users, groups, subjects, records] = await Promise.all([
      repo.sessions.list(), repo.lessons.list(), repo.users.list(), repo.groups.list(), repo.subjects.list(), repo.records.list(),
    ]);
    const lessonById = new Map(lessons.map((x) => [x.id, x]));
    const userById = new Map(users.map((x) => [x.id, x]));
    const groupById = new Map(groups.map((x) => [x.id, x]));
    const subjectById = new Map(subjects.map((x) => [x.id, x]));
    const sessionById = new Map(sessions.filter((s) => {
      if (user.role === 'TEACHER') return s.teacherId === user.id;
      return true;
    }).map((s) => [s.id, s]));
    const out: Row[] = [];
    for (const r of records) {
      const s = sessionById.get(r.sessionId);
      const lesson = s && lessonById.get(s.lessonId);
      const st = userById.get(r.studentId);
      if (!s || !lesson || !st) continue;
      if (user.role === 'STUDENT' && r.studentId !== user.id) continue;
      const date = localDate(s.startedAt);
      if (f.sessionId && s.id !== f.sessionId) continue;
      if (f.groupId && lesson.groupId !== f.groupId) continue;
      if (f.subjectId && lesson.subjectId !== f.subjectId) continue;
      if (f.from && date < f.from) continue;
      if (f.to && date > f.to) continue;
      out.push({
        date, time: localTime(s.startedAt), sessionId: s.id, groupId: lesson.groupId, group: groupById.get(lesson.groupId)?.name ?? '',
        subjectId: lesson.subjectId, subject: subjectById.get(lesson.subjectId)?.name ?? '', sessionType: s.sessionType, studentId: st.id, student: st.fullName,
        status: r.status, markedAt: r.markedAt.toISOString(), distanceM: r.distanceM, manual: r.manual,
      });
    }
    return out.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || a.student.localeCompare(b.student, 'kk'));
  }

  return {
    rows(user: User, f: ReportFilter) {
      if (user.role === 'STUDENT') throw new AppError(403, 'FORBIDDEN');
      return rows(user, f);
    },

    async overview(user: User, f: ReportFilter) {
      if (user.role === 'STUDENT') throw new AppError(403, 'FORBIDDEN');
      const rs = await rows(user, f);
      const series = (key: (r: Row) => string) =>
        [...groupBy(rs, key)].map(([date, x]) => ({ date, ...totals(x) })).sort((a, b) => a.date.localeCompare(b.date));
      const byGroup = [...groupBy(rs, (r) => r.groupId)]
        .map(([groupId, x]) => ({ groupId, name: x[0].group, ...totals(x) })).sort((a, b) => b.percent - a.percent);
      const bySubject = [...groupBy(rs, (r) => r.subjectId)]
        .map(([subjectId, x]) => ({ subjectId, name: x[0].subject, ...totals(x) })).sort((a, b) => b.percent - a.percent);
      const bySessionType = [...groupBy(rs, (r) => r.sessionType)]
        .map(([sessionType, x]) => ({ sessionType, ...totals(x) })).sort((a, b) => a.sessionType.localeCompare(b.sessionType));
      const risk = [...groupBy(rs, (r) => r.studentId)]
        .map(([studentId, x]) => ({ studentId, fullName: x[0].student, group: x[0].group, ...totals(x) }))
        .filter((x) => x.percent < 75).sort((a, b) => a.percent - b.percent);
      return { totals: totals(rs), byDay: series((r) => r.date), byWeek: series((r) => mondayOf(r.date)), byGroup, bySubject, bySessionType, risk };
    },

    /** Личная статистика студента: процент по каждому предмету и история отметок. */
    async me(user: User) {
      const rs = await rows(user);
      const perSubject = [...groupBy(rs, (r) => r.subjectId)]
        .map(([subjectId, x]) => ({ subjectId, name: x[0].subject, ...totals(x) })).sort((a, b) => a.name.localeCompare(b.name, 'kk'));
      return {
        overall: totals(rs), perSubject,
        history: rs.slice(0, 150).map((r) => ({ date: r.date, time: r.time, subject: r.subject, sessionType: r.sessionType, status: r.status, markedAt: r.markedAt, distanceM: r.distanceM })),
      };
    },
  };
}
