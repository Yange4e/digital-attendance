import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Building, Group, Lesson, Repository, AttRecord, AttSession, Crud, Room, Subject, User } from '../types';

const newId = () => `mem-${crypto.randomUUID()}`;

function memCrud<T extends { id: string }>(seed: T[], uniqueKey?: (x: Omit<T, 'id'>) => string): Crud<T> {
  const m = new Map<string, T>(seed.map((x) => [x.id, x]));
  const keys = new Set<string>(uniqueKey ? seed.map((x) => uniqueKey(x)) : []);
  return {
    async list() { return [...m.values()]; },
    async get(id) { return m.get(id) ?? null; },
    async create(data) {
      if (uniqueKey) {
        const k = uniqueKey(data);
        if (keys.has(k)) throw new Error('UNIQUE_VIOLATION');
        keys.add(k);
      }
      const item = { ...data, id: newId() } as unknown as T;
      m.set(item.id, item);
      return item;
    },
    async update(id, data) {
      const cur = m.get(id);
      if (!cur) return null;
      const next = { ...cur, ...data } as T;
      m.set(id, next);
      return next;
    },
    async remove(id) {
      const cur = m.get(id);
      if (cur && uniqueKey) keys.delete(uniqueKey(cur));
      return m.delete(id);
    },
  };
}

export function createMemoryRepository(): Repository {
  const users = memCrud<User>([{
    id: 'admin', email: process.env.ADMIN_EMAIL || 'dekanat@korkyt.kz',
    passwordHash: bcrypt.hashSync(process.env.ADMIN_PASSWORD || 'change-this-password', 12),
    fullName: 'Деканат', firstName: 'Деканат', lastName: '', phone: null, role: 'ADMIN', groupId: null,
  }]);
  const groups = memCrud<Group>([]);
  const sessions = memCrud<AttSession>([]);
  const records = memCrud<AttRecord>([], (r) => `${r.sessionId}:${r.studentId}`);
  return {
    users, groups, sessions, records,
    subjects: memCrud<Subject>([]), buildings: memCrud<Building>([]), rooms: memCrud<Room>([]), lessons: memCrud<Lesson>([]),
    async findUserByEmail(email) { return (await users.list()).find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null; },
    async activeSessions() { return (await sessions.list()).filter((x) => x.status === 'ACTIVE'); },
    async recordsBySession(id) { return (await records.list()).filter((r) => r.sessionId === id); },
    async findRecord(sessionId, studentId) { return (await records.list()).find((r) => r.sessionId === sessionId && r.studentId === studentId) ?? null; },
    async ping() {},
  };
}
