import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
async function main() {
  const email = (process.env.ADMIN_EMAIL || 'dekanat@korkyt.kz').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 12) throw new Error('Set ADMIN_PASSWORD (at least 12 characters) in backend/.env before reset.');
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction(async (tx) => {
    await tx.attendanceRecord.deleteMany();
    await tx.attendanceSession.deleteMany();
    await tx.lesson.deleteMany();
    await tx.room.deleteMany();
    await tx.building.deleteMany();
    await tx.subject.deleteMany();
    await tx.group.deleteMany();
    await tx.user.deleteMany();
    await tx.user.create({ data: { email, passwordHash, fullName: 'Деканат', firstName: 'Деканат', lastName: '', role: 'ADMIN' } });
  });
  console.log(`Database cleared; only system administrator remains: ${email}`);
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
