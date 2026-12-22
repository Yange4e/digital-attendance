import { PrismaClient } from '@prisma/client';
import { Crud, Repository } from '../types';

/* eslint-disable @typescript-eslint/no-explicit-any */
function crud<T extends { id: string }>(delegate: any): Crud<T> {
  return {
    list: () => delegate.findMany({ orderBy: { id: 'asc' } }),
    get: (id) => delegate.findUnique({ where: { id } }),
    create: (data) => delegate.create({ data }),
    async update(id, data) {
      try { return await delegate.update({ where: { id }, data }); } catch { return null; }
    },
    async remove(id) {
      try { await delegate.delete({ where: { id } }); return true; } catch { return false; }
    },
  };
}

export function createPrismaRepository(): Repository {
  const prisma = new PrismaClient();
  return {
    users: crud(prisma.user),
    groups: crud(prisma.group),
    subjects: crud(prisma.subject),
    buildings: crud(prisma.building),
    rooms: crud(prisma.room),
    lessons: crud(prisma.lesson),
    sessions: crud(prisma.attendanceSession),
    records: crud(prisma.attendanceRecord),
    findUserByEmail: (email) => prisma.user.findUnique({ where: { email: email.toLowerCase() } }) as any,
    activeSessions: () => prisma.attendanceSession.findMany({ where: { status: 'ACTIVE' } }) as any,
    recordsBySession: (sessionId) => prisma.attendanceRecord.findMany({ where: { sessionId } }) as any,
    findRecord: (sessionId, studentId) =>
      prisma.attendanceRecord.findUnique({ where: { sessionId_studentId: { sessionId, studentId } } }) as any,
    ping: async () => { await prisma.$queryRaw`SELECT 1`; },
  };
}
