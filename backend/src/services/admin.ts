import bcrypt from 'bcryptjs';
import { AppError } from '../lib/errors';
import { Crud, Repository, Role } from '../types';

export const ENTITIES = ['users', 'groups', 'subjects', 'buildings', 'rooms', 'lessons'] as const;
export type Entity = (typeof ENTITIES)[number];

export function makeAdminService(repo: Repository) {
  const strip = <T extends object>(x: T) => { const { passwordHash: _p, ...rest } = x as T & { passwordHash?: string }; return rest; };

  /** Запрещаем удаление, если на запись ссылаются другие данные. */
  async function inUse(entity: Entity, id: string): Promise<boolean> {
    const lessons = await repo.lessons.list();
    switch (entity) {
      case 'groups': return lessons.some((l) => l.groupId === id) || (await repo.users.list()).some((u) => u.groupId === id);
      case 'subjects': return lessons.some((l) => l.subjectId === id);
      case 'buildings': return (await repo.rooms.list()).some((r) => r.buildingId === id);
      case 'rooms': return lessons.some((l) => l.roomId === id) || (await repo.sessions.list()).some((s) => s.roomId === id);
      case 'users': return lessons.some((l) => l.teacherId === id);
      default: return false;
    }
  }
  const crudOf = (e: Entity): Crud<any> => repo[e === 'users' ? 'users' : e] as Crud<any>; // eslint-disable-line @typescript-eslint/no-explicit-any

  return {
    async list(e: Entity) {
      const items = await crudOf(e).list();
      return e === 'users' ? items.map(strip) : items;
    },
    async create(e: Entity, data: Record<string, unknown>) {
      if (e === 'users') {
        const { password, ...rest } = data as { password?: string; email?: string };
        if (!password) throw new AppError(400, 'VALIDATION', { field: 'password' });
        if (await repo.findUserByEmail(String(rest.email))) throw new AppError(409, 'EMAIL_TAKEN');
        const created = await repo.users.create({ firstName: '', lastName: '', phone: null, ...(rest as object), email: String(rest.email).toLowerCase(), passwordHash: await bcrypt.hash(password, 10) } as never);
        return strip(created);
      }
      if (e === 'groups') await validateCurator(data.curatorId);
      if (e === 'groups') data = { ...data, curatorId: data.curatorId == null ? null : String(data.curatorId) };
      return crudOf(e).create(data);
    },
    async update(e: Entity, id: string, data: Record<string, unknown>) {
      let patch = data;
      if (e === 'users') {
        const { password, ...rest } = data as { password?: string; email?: string };
        patch = { ...rest };
        if (rest.email) patch.email = String(rest.email).toLowerCase();
        if (password) patch.passwordHash = await bcrypt.hash(password, 10);
        if (patch.role && (patch.role as Role) !== 'STUDENT' && !('groupId' in patch)) patch.groupId = null;
      }
      if (e === 'groups' && 'curatorId' in patch) await validateCurator(patch.curatorId);
      const updated = await crudOf(e).update(id, patch);
      if (!updated) throw new AppError(404, 'NOT_FOUND');
      return e === 'users' ? strip(updated) : updated;
    },
    async remove(e: Entity, id: string, currentUserId: string) {
      if (e === 'users' && id === currentUserId) throw new AppError(409, 'CANNOT_DELETE_SELF');
      if (await inUse(e, id)) throw new AppError(409, 'IN_USE');
      if (!(await crudOf(e).remove(id))) throw new AppError(404, 'NOT_FOUND');
      return { ok: true };
    },
    /** Справочники для форм и выбора занятий. */
    async lookup(user: { id: string; role: Role }) {
      const [groups, subjects, buildings, rooms, lessons, users] = await Promise.all([
        repo.groups.list(), repo.subjects.list(), repo.buildings.list(), repo.rooms.list(), repo.lessons.list(), repo.users.list(),
      ]);
      const teachers = users.filter((u) => u.role === 'TEACHER').map((u) => ({ id: u.id, fullName: u.fullName }));
      const name = <T extends { id: string; name: string }>(arr: T[], id: string) => arr.find((x) => x.id === id)?.name ?? '';
      const views = lessons
        .filter((l) => user.role === 'ADMIN' || l.teacherId === user.id || groups.some((g) => g.id === l.groupId && g.curatorId === user.id))
        .map((l) => {
          const room = rooms.find((r) => r.id === l.roomId);
          return {
            ...l, subject: name(subjects, l.subjectId), group: name(groups, l.groupId), room: room?.name ?? '',
            building: room ? name(buildings, room.buildingId) : '', teacher: teachers.find((t) => t.id === l.teacherId)?.fullName ?? '',
          };
        })
        .sort((a, b) => a.weekday - b.weekday || a.startTime.localeCompare(b.startTime));
      return { groups, subjects, buildings, rooms, lessons: views, teachers };
    },
  };

  async function validateCurator(id: unknown) {
    if (id == null || id === '') return;
    const curator = await repo.users.get(String(id));
    if (!curator || curator.role !== 'TEACHER') throw new AppError(400, 'CURATOR_MUST_BE_TEACHER');
  }
}
