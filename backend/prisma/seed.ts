import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
async function main() {
  const email = (process.env.ADMIN_EMAIL || 'dekanat@korkyt.kz').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 12) throw new Error('Set ADMIN_PASSWORD (at least 12 characters) in backend/.env before seeding.');
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    create: { email, passwordHash, fullName: 'Деканат', firstName: 'Деканат', lastName: '', role: 'ADMIN' },
    update: { passwordHash, fullName: 'Деканат', firstName: 'Деканат', lastName: '', role: 'ADMIN', groupId: null },
  });
  console.log(`System administrator ensured: ${email}`);
}
main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
