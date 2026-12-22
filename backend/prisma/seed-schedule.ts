import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const credentialsPath = resolve(process.cwd(), '.teacher-credentials.json');
type SavedCredential = { fullName: string; email: string; password: string };
let savedCredentials: Record<string, SavedCredential> = {};

const teachers = [
  { fullName: 'Ерниязова Жанат Нурахметовна', email: 'zhanat.erniyazova@korkyt.kz' },
  { fullName: 'Дәуітбаева Айгүл Оспанқызы', email: 'aigul.dauitbaeva@korkyt.kz' },
  { fullName: 'Мирас Гульвира Ақанасқызы', email: 'gulvira.miras@korkyt.kz' },
  { fullName: 'Махамбаева Индира Утепбергеновна', email: 'indira.makhambayeva@korkyt.kz' },
  { fullName: 'Бексейтова Айнұр Болатбеккызы', email: 'ainur.bekseitova@korkyt.kz' },
  { fullName: 'Кабдолдина Назым Оралхановна', email: 'nazym.kabdoldina@korkyt.kz' },
  { fullName: 'Ыдырыс Еркебұлан Жалғасұлы', email: 'erkebulan.ydyrys@korkyt.kz' },
  { fullName: 'Өтеген Гүлзат Жаңабайқызы', email: 'gulzat.otegen@korkyt.kz' },
  { fullName: 'Абдуллаев Оралбек Уразбекугли', email: 'oralbek.abdullaev@korkyt.kz' },
  { fullName: 'Турлугулова Нуржанар Абсаматовна', email: 'nurzhanar.turlugulova@korkyt.kz' },
  { fullName: 'Қоңырбаев Н.', email: 'n.qonyrbayev@korkyt.kz' },
  { fullName: 'Кәрім Н.', email: 'n.karim@korkyt.kz' },
];

const getNameParts = (fullName: string) => {
  const [surname = '', ...rest] = fullName.trim().split(/\s+/);
  return { firstName: rest[0] ?? surname, lastName: [surname, ...rest.slice(1)].filter(Boolean).join(' ') };
};

async function ensureTeacher(input: (typeof teachers)[number]) {
  const { firstName, lastName } = getNameParts(input.fullName);
  const existingByEmail = await prisma.user.findUnique({ where: { email: input.email } });
  const existing = existingByEmail ?? await prisma.user.findFirst({ where: { role: 'TEACHER', fullName: input.fullName } });
  if (existing) {
    const resetAigulPassword = input.email === 'aigul.dauitbaeva@korkyt.kz' && process.env.SEED_RESET_AIGUL_PASSWORD === 'true';
    const password = resetAigulPassword ? `Teach-${randomBytes(5).toString('hex').toUpperCase()}!` : null;
    const update: Prisma.UserUpdateInput = { fullName: input.fullName, firstName, lastName, role: 'TEACHER' };
    if (password) update.passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.update({
      where: { id: existing.id }, data: update,
    });
    if (password) {
      const credential = { fullName: input.fullName, email: user.email, password };
      savedCredentials[user.email] = credential;
      return { user, created: false, credential };
    }
    return { user, created: false };
  }
  const password = `Teach-${randomBytes(5).toString('hex').toUpperCase()}!`;
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.upsert({
    where: { email: input.email },
    create: { email: input.email, passwordHash, fullName: input.fullName, firstName, lastName, phone: null, role: 'TEACHER', groupId: null },
    // Повторный запуск не меняет пароль уже зарегистрированного преподавателя.
    update: { fullName: input.fullName, firstName, lastName, role: 'TEACHER' },
  });
  const credential = { fullName: input.fullName, email: user.email, password };
  savedCredentials[user.email] = credential;
  return { user, created: true, credential };
}

type Slot = { weekday: number; start: string; end: string; subject: string; teacher: string; room: string };
const schedule: Slot[] = [
  { weekday: 1, start: '11:30', end: '12:20', subject: 'Үлкен деректерді талдау', teacher: 'Кабдолдина Назым Оралхановна', room: '315' },
  { weekday: 1, start: '12:50', end: '13:40', subject: 'Жасанды интеллект технологиясы', teacher: 'Қоңырбаев Н.', room: '318' },
  { weekday: 1, start: '12:50', end: '13:40', subject: 'Үлкен деректерді талдау', teacher: 'Кабдолдина Назым Оралхановна', room: '315' },
  { weekday: 1, start: '13:50', end: '14:40', subject: 'Жасанды интеллект технологиясы', teacher: 'Өтеген Гүлзат Жаңабайқызы', room: '317' },
  { weekday: 1, start: '14:50', end: '15:40', subject: 'Мобильді қондырғылар үшін қосымшаны құру', teacher: 'Дәуітбаева Айгүл Оспанқызы', room: '317' },
  { weekday: 1, start: '15:50', end: '16:40', subject: 'Мобильді қондырғылар үшін қосымшаны құру', teacher: 'Дәуітбаева Айгүл Оспанқызы', room: '116' },
  { weekday: 1, start: '16:50', end: '17:40', subject: 'Үлкен деректерді талдау', teacher: 'Бексейтова Айнұр Болатбеккызы', room: '326' },
  { weekday: 1, start: '17:50', end: '18:40', subject: 'Үлкен деректерді талдау', teacher: 'Бексейтова Айнұр Болатбеккызы', room: '326' },
  { weekday: 2, start: '13:50', end: '14:40', subject: 'Жасанды интеллект технологиясы', teacher: 'Өтеген Гүлзат Жаңабайқызы', room: '326' },
  { weekday: 2, start: '14:50', end: '15:40', subject: 'Talent менеджмент жүйесі', teacher: 'Турлугулова Нуржанар Абсаматовна', room: '317' },
  { weekday: 2, start: '15:50', end: '16:40', subject: 'Talent менеджмент жүйесі', teacher: 'Турлугулова Нуржанар Абсаматовна', room: '317' },
  { weekday: 2, start: '16:50', end: '17:40', subject: 'Үлкен деректерді талдау', teacher: 'Кабдолдина Назым Оралхановна', room: '326' },
  { weekday: 3, start: '12:50', end: '13:40', subject: 'Мобильді қондырғылар үшін қосымшаны құру', teacher: 'Мирас Гульвира Ақанасқызы', room: '407' },
  { weekday: 3, start: '12:50', end: '13:40', subject: 'Жасанды интеллект технологиясы', teacher: 'Қоңырбаев Н.', room: '318' },
  { weekday: 3, start: '13:50', end: '14:40', subject: 'Жасанды интеллект технологиясы', teacher: 'Қоңырбаев Н.', room: '318' },
  { weekday: 3, start: '14:50', end: '15:40', subject: 'Экономика және өндірісті ұйымдастыру', teacher: 'Ерниязова Жанат Нурахметовна', room: '413' },
  { weekday: 3, start: '15:50', end: '16:40', subject: 'Экономика және өндірісті ұйымдастыру', teacher: 'Ерниязова Жанат Нурахметовна', room: '413' },
  { weekday: 3, start: '16:50', end: '17:40', subject: 'R&D менеджмент және инновация', teacher: 'Кәрім Н.', room: '318' },
  { weekday: 3, start: '17:50', end: '18:40', subject: 'R&D менеджмент және инновация', teacher: 'Кәрім Н.', room: '318' },
  { weekday: 3, start: '18:50', end: '19:40', subject: 'R&D менеджмент және инновация', teacher: 'Кәрім Н.', room: '318' },
  { weekday: 4, start: '13:50', end: '14:40', subject: 'Экономика және өндірісті ұйымдастыру', teacher: 'Ерниязова Жанат Нурахметовна', room: '122' },
  { weekday: 4, start: '14:50', end: '15:40', subject: 'Мобильді қондырғылар үшін қосымшаны құру', teacher: 'Дәуітбаева Айгүл Оспанқызы', room: '324' },
  { weekday: 4, start: '15:50', end: '16:40', subject: 'Кәсіпорында қаржылық жоспарлау және бюджеттеу', teacher: 'Ыдырыс Еркебұлан Жалғасұлы', room: '317' },
  { weekday: 4, start: '15:50', end: '16:40', subject: 'Мобильді қондырғылар үшін қосымшаны құру', teacher: 'Мирас Гульвира Ақанасқызы', room: '407' },
  { weekday: 4, start: '16:50', end: '17:40', subject: 'Кәсіпорында қаржылық жоспарлау және бюджеттеу', teacher: 'Ыдырыс Еркебұлан Жалғасұлы', room: '320' },
  { weekday: 5, start: '11:30', end: '12:40', subject: 'R&D менеджмент және инновация', teacher: 'Махамбаева Индира Утепбергеновна', room: '203' },
  { weekday: 5, start: '12:50', end: '13:40', subject: 'Кәсіпорында қаржылық жоспарлау және бюджеттеу', teacher: 'Ыдырыс Еркебұлан Жалғасұлы', room: '100' },
  { weekday: 5, start: '13:50', end: '14:40', subject: 'Кәсіпорында қаржылық жоспарлау және бюджеттеу', teacher: 'Ыдырыс Еркебұлан Жалғасұлы', room: '100' },
  { weekday: 5, start: '14:50', end: '15:40', subject: 'Talent менеджмент жүйесі', teacher: 'Турлугулова Нуржанар Абсаматовна', room: '318' },
  { weekday: 5, start: '15:50', end: '16:40', subject: 'Talent менеджмент жүйесі', teacher: 'Турлугулова Нуржанар Абсаматовна', room: '318' },
];

async function main() {
  savedCredentials = await readFile(credentialsPath, 'utf8')
    .then((raw) => JSON.parse(raw) as Record<string, SavedCredential>).catch(() => ({}));
  const teacherResults = new Map<string, Awaited<ReturnType<typeof ensureTeacher>>>();
  for (const teacher of teachers) teacherResults.set(teacher.fullName, await ensureTeacher(teacher));

  const curator = teacherResults.get('Дәуітбаева Айгүл Оспанқызы')!.user;
  const building = await prisma.building.upsert({
    where: { name: '5-ғимарат (5ғ)' },
    create: { name: '5-ғимарат (5ғ)', latitude: 44.81435, longitude: 65.51616, radiusM: 80 },
    update: { latitude: 44.81435, longitude: 65.51616 },
  });
  const group = await prisma.group.upsert({
    where: { name: 'ИС-23-1 п/я' }, create: { name: 'ИС-23-1 п/я', curatorId: curator.id },
    update: { curatorId: curator.id },
  });

  const oldGroup = await prisma.group.findUnique({ where: { name: 'ИС-23-1' } });
  const moved = oldGroup ? await prisma.user.updateMany({
    where: { groupId: oldGroup.id, role: 'STUDENT' }, data: { groupId: group.id },
  }) : { count: 0 };

  const subjects = [...new Set(schedule.map((s) => s.subject))];
  const subjectIds = new Map<string, string>();
  for (const name of subjects) {
    const subject = await prisma.subject.upsert({ where: { name }, create: { name }, update: {} });
    subjectIds.set(name, subject.id);
  }
  const roomIds = new Map<string, string>();
  for (const name of [...new Set(schedule.map((s) => s.room))]) {
    const room = await prisma.room.upsert({
      where: { buildingId_name: { buildingId: building.id, name } }, create: { buildingId: building.id, name }, update: {},
    });
    roomIds.set(name, room.id);
  }

  let createdLessons = 0;
  for (const slot of schedule) {
    const teacher = teacherResults.get(slot.teacher)?.user;
    const subjectId = subjectIds.get(slot.subject);
    const roomId = roomIds.get(slot.room);
    if (!teacher || !subjectId || !roomId) throw new Error(`Пропущены связи в расписании: ${slot.subject} / ${slot.teacher} / ${slot.room}`);
    const where: Prisma.LessonWhereInput = {
      groupId: group.id, weekday: slot.weekday, startTime: slot.start, subjectId, roomId,
    };
    const existing = await prisma.lesson.findFirst({ where });
    if (existing) {
      await prisma.lesson.update({ where: { id: existing.id }, data: { endTime: slot.end, teacherId: teacher.id } });
    } else {
      await prisma.lesson.create({
        data: { groupId: group.id, weekday: slot.weekday, startTime: slot.start, endTime: slot.end, subjectId, roomId, teacherId: teacher.id },
      });
      createdLessons++;
    }
  }

  const createdCredentials = [...teacherResults.values()].flatMap((x) => x.credential ? [x.credential] : []);
  if (createdCredentials.length) {
    await writeFile(credentialsPath, `${JSON.stringify(savedCredentials, null, 2)}\n`, 'utf8');
  }
  const rosterCount = await prisma.user.count({ where: { role: 'STUDENT', groupId: group.id } });
  const totalLessons = await prisma.lesson.count({ where: { groupId: group.id } });
  console.log(JSON.stringify({
    building: { name: building.name, latitude: building.latitude, longitude: building.longitude, radiusM: building.radiusM },
    group: group.name, curator: curator.fullName, movedStudents: moved.count, studentsInGroup: rosterCount,
    teacherCount: teachers.length, subjects: subjects.length, rooms: roomIds.size, lessonsAdded: createdLessons, lessonsInGroup: totalLessons,
    credentialsFile: createdCredentials.length ? credentialsPath : null,
    credentials: Object.values(savedCredentials),
  }, null, 2));
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
