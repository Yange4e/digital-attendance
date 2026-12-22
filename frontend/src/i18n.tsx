import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';

export type Lang = 'kk' | 'ru' | 'en';

const kk = {
  'app.name': 'Digital Attendance',
  'app.univ': 'Қорқыт ата атындағы Қызылорда университеті',
  'app.tagline': 'Студенттердің сабаққа қатысуын бақылау жүйесі',
  'login.title': 'Жүйеге кіру', 'login.email': 'Электрондық пошта', 'login.password': 'Құпиясөз', 'login.submit': 'Кіру',
  'login.register': 'Тіркелу', 'login.loginTab': 'Кіру', 'login.registerHint': 'Жаңа студенттік аккаунт жасау',
  'settings.title': 'Сервер мекенжайы', 'settings.url': 'API сервер URL', 'settings.save': 'Сақтау', 'settings.reset': 'Әдепкіге қайтару',
  'f.firstName': 'Аты', 'f.lastName': 'Тегі', 'f.phone': 'Телефон нөмірі', 'f.noGroup': 'Топсыз', 'f.curator': 'Куратор',
  'nav.curator': 'Топ кураторы', 'curator.title': 'Куратор топтары', 'curator.group': 'Топ', 'curator.student': 'Студент',
  'curator.addStudent': 'Студентті топқа қосу', 'curator.empty': 'Қазір сізге куратор тобы бекітілмеген',
  'role.ADMIN': 'Әкімші (Деканат)', 'role.TEACHER': 'Оқытушы', 'role.STUDENT': 'Студент',
  'nav.session': 'Сабақты бастау', 'nav.history': 'Ведомостер', 'nav.stats': 'Статистика', 'nav.scan': 'Белгілену',
  'nav.my': 'Менің қатысуым', 'nav.manage': 'Басқару', 'nav.logout': 'Шығу',
  'manage.users': 'Пайдаланушылар', 'manage.groups': 'Топтар', 'manage.subjects': 'Пәндер', 'manage.teachers': 'Оқытушылар', 'manage.teacherCreate': 'Оқытушыны қосу',
  'manage.buildings': 'Корпустар (геозона)', 'manage.rooms': 'Аудиториялар', 'manage.lessons': 'Сабақ кестесі',
  'common.save': 'Сақтау', 'common.cancel': 'Бас тарту', 'common.add': 'Қосу', 'common.edit': 'Өзгерту', 'common.delete': 'Жою',
  'common.confirmDelete': 'Жазбаны жою керек пе?', 'common.loading': 'Жүктелуде…', 'common.empty': 'Деректер жоқ',
  'common.search': 'Іздеу', 'common.copy': 'Көшіру', 'common.copied': 'Көшірілді', 'common.all': 'Барлығы', 'common.open': 'Ашу',
  'status.PRESENT': 'Қатысты', 'status.LATE': 'Кешікті', 'status.ABSENT': 'Қатыспады', 'status.PENDING': 'Күтілуде',
  'type.LECTURE': 'Дәріс', 'type.PRACTICE': 'Практика', 'type.LABORATORY': 'Зертханалық',
  's.title': 'Белгілеу сессиясын бастау', 's.lesson': 'Сабақ (пән · топ)', 's.room': 'Аудитория', 's.type': 'Сабақ түрі',
  's.duration': 'QR әрекет ету уақыты, мин', 's.window': 'Токен жаңарту, сек', 's.radius': 'Рұқсат етілген радиус, м',
  's.late': 'Кешігу шегі, мин', 's.startBtn': 'Сессияны бастау', 's.noLessons': 'Сізге бекітілген сабақ жоқ',
  's.active': 'Белсенді сессиялар', 's.live': 'Тікелей эфир', 's.closed': 'Сессия жабық', 's.timeLeft': 'QR жарамды',
  's.rotates': 'Жаңа токен', 's.scanHint': 'Студенттер QR-ды қолданбадан сканерлейді. Скриншот {n} сек ішінде ескіреді.',
  's.code': 'Қолмен енгізу коды', 's.enlarge': 'QR-кодты үлкейту', 's.end': 'Сессияны аяқтау',
  's.confirmEnd': 'Сессияны аяқтау керек пе? Белгіленбегендер «Қатыспады» болады.', 's.roster': 'Студенттер тізімі',
  's.student': 'Студент', 's.marked': 'Белгі уақыты', 's.distance': 'Қашықтық', 's.manualMark': 'қолмен',
  's.setStatus': 'Мәртебені өзгерту', 's.startedAt': 'Басталуы', 's.offline': 'Байланыс жоқ, қайта қосылуда…', 's.geozone': 'Геозона',
  'h.title': 'Қатысу ведомосі',
  'col.date': 'Күні', 'col.time': 'Уақыты', 'col.group': 'Топ', 'col.subject': 'Пән', 'col.sessionType': 'Сабақ түрі', 'col.room': 'Аудитория', 'col.student': 'Студент',
  'col.status': 'Мәртебе', 'col.distance': 'Қашықтық, м', 'col.manual': 'Қолмен',
  'st.title': 'Қатысу аналитикасы', 'st.overall': 'Жалпы қатысу', 'st.trend': 'Қатысу динамикасы, %', 'st.day': 'Күндер',
  'st.week': 'Апталар', 'st.pie': 'Мәртебелер бөлінісі', 'st.groups': 'Топтар рейтингі', 'st.risk': 'Қауіп тобындағы студенттер (<75%)',
  'st.noRisk': 'Қауіп тобында студент жоқ', 'st.from': 'Бастап', 'st.to': 'Дейін', 'st.records': 'Жазбалар', 'st.bySessionType': 'Сабақ түрлері бойынша',
  'sc.title': 'Сабаққа белгілену', 'sc.camera': 'QR сканерлеу', 'sc.startCam': 'Камераны қосу', 'sc.stopCam': 'Тоқтату',
  'sc.cameraError': 'Камераға қол жеткізу мүмкін емес. Рұқсатты тексеріңіз немесе кодты қолмен енгізіңіз.',
  'sc.manual': 'Кодты қолмен енгізу', 'sc.submit': 'Белгілену', 'sc.gps': 'Геолокация', 'sc.gpsCheck': 'Орынды тексеру',
  'sc.activeClasses': 'Қазір белгілеу ашық сабақтар', 'sc.noActive': 'Қазір сіздің тобыңыздың белсенді сабағы жоқ',
  'sc.distanceTo': 'Аудиторияға дейін: {d} м (рұқсат: {r} м)', 'sc.inZone': 'Аймақтасыз', 'sc.outZone': 'Аймақтан тыс',
  'sc.marked': 'Қатысу белгіленді', 'sc.alreadyMarked': 'Белгіленді', 'sc.demo': 'Демо-GPS (ПК-де тексеру үшін)',
  'sc.demoOff': 'Өшірулі', 'sc.demoIn': 'Аудиторияда', 'sc.demoOut': 'Алыс', 'sc.gettingGps': 'Орын анықталуда…', 'sc.accuracy': 'Дәлдік ±{a} м',
  'my.title': 'Менің қатысуым', 'my.overall': 'Жалпы көрсеткіш', 'my.perSubject': 'Пәндер бойынша', 'my.history': 'Белгілер тарихы',
  'my.warn': '75%-дан төмен — рұқсат жоғалу қаупі',
  'ex.xlsx': 'Excel (.xlsx)', 'ex.csv': 'CSV', 'ex.pdf': 'PDF / Басып шығару', 'ex.title': 'Қатысу ведомосі',
  'ex.generated': 'Қалыптастырылды', 'ex.teacher': 'Оқытушының қолы', 'ex.export': 'Экспорт',
  'f.email': 'Email', 'f.fullName': 'Аты-жөні', 'f.role': 'Рөл', 'f.group': 'Топ', 'f.password': 'Құпиясөз',
  'f.passwordKeep': '(бос — өзгермейді)', 'f.name': 'Атауы', 'f.lat': 'Ендік (lat)', 'f.lng': 'Бойлық (lng)', 'f.radius': 'Радиус, м',
  'f.building': 'Корпус', 'f.subject': 'Пән', 'f.teacher': 'Оқытушы', 'f.room': 'Аудитория', 'f.weekday': 'Апта күні',
  'f.start': 'Басталуы', 'f.end': 'Аяқталуы', 'f.useMyLocation': 'Менің орным',
  'wd.1': 'Дүйсенбі', 'wd.2': 'Сейсенбі', 'wd.3': 'Сәрсенбі', 'wd.4': 'Бейсенбі', 'wd.5': 'Жұма', 'wd.6': 'Сенбі', 'wd.7': 'Жексенбі',
  'err.INVALID_CREDENTIALS': 'Email немесе құпиясөз қате', 'err.UNAUTHORIZED': 'Сессия аяқталды, қайта кіріңіз',
  'err.FORBIDDEN': 'Рұқсат жоқ', 'err.QR_INVALID': 'QR-код жарамсыз', 'err.QR_EXPIRED': 'QR-код ескірді. Экрандағы жаңасын сканерлеңіз',
  'err.SESSION_CLOSED': 'Белгілеу сессиясы жабылған', 'err.NOT_IN_GROUP': 'Бұл сабақ сіздің тобыңызға тиесілі емес',
  'err.ALREADY_MARKED': 'Сіз бұл сабаққа белгіленіп қойғансыз',
  'err.GPS_INACCURATE': 'GPS дәлдігі төмен (±{a} м). Ашық жерге шығып, қайталаңыз',
  'err.TOO_FAR': 'Сіз аудиториядан тым алыссыз: {d} м (рұқсат: {r} м). Тіркеу бұғатталды',
  'err.SESSION_ALREADY_ACTIVE': 'Бұл сабақ үшін сессия әлдеқашан ашық',
  'err.IN_USE': 'Жазба басқа деректермен байланысты, жою мүмкін емес', 'err.EMAIL_TAKEN': 'Бұл email бос емес',
  'err.VALIDATION': 'Өрістерді тексеріңіз', 'err.NETWORK': 'Серверге қосылу мүмкін емес', 'err.NETWORK_TIMEOUT': 'Сервер жауап бермеді. Желі мен PostgreSQL күйін тексеріп, қайталаңыз', 'err.DATABASE_UNAVAILABLE': 'Дерекқор қолжетімсіз. Docker/PostgreSQL күйін тексеріңіз', 'err.GROUP_NOT_FOUND': 'Топ табылмады', 'err.STUDENT_NOT_AVAILABLE': 'Студентті бұл топқа қосу мүмкін емес', 'err.CURATOR_MUST_BE_TEACHER': 'Куратор ретінде оқытушыны таңдаңыз', 'err.NOT_FOUND': 'Табылмады',
  'err.TOO_MANY_ATTEMPTS': 'Тым көп әрекет. Бір минуттан кейін қайталаңыз', 'err.CANNOT_DELETE_SELF': 'Өзіңізді жоюға болмайды',
  'err.GPS_DENIED': 'Геолокацияға рұқсат берілмеген', 'err.GPS_UNAVAILABLE': 'Орынды анықтау мүмкін емес', 'err.GENERIC': 'Қате орын алды',
};

type Key = keyof typeof kk;

const ru: Record<Key, string> = {
  'app.name': 'Digital Attendance',
  'app.univ': 'Кызылординский университет имени Коркыт Ата',
  'app.tagline': 'Система контроля посещаемости студентов',
  'login.title': 'Вход в систему', 'login.email': 'Электронная почта', 'login.password': 'Пароль', 'login.submit': 'Войти',
  'login.register': 'Регистрация', 'login.loginTab': 'Войти', 'login.registerHint': 'Создать аккаунт студента',
  'settings.title': 'Адрес сервера', 'settings.url': 'URL API сервера', 'settings.save': 'Сохранить', 'settings.reset': 'Сбросить',
  'f.firstName': 'Имя', 'f.lastName': 'Фамилия', 'f.phone': 'Номер телефона', 'f.noGroup': 'Без группы', 'f.curator': 'Куратор',
  'nav.curator': 'Кураторство', 'curator.title': 'Курируемые группы', 'curator.group': 'Группа', 'curator.student': 'Студент',
  'curator.addStudent': 'Добавить студента в группу', 'curator.empty': 'За вами пока не закреплены группы',
  'role.ADMIN': 'Администратор (Деканат)', 'role.TEACHER': 'Преподаватель', 'role.STUDENT': 'Студент',
  'nav.session': 'Начать занятие', 'nav.history': 'Ведомости', 'nav.stats': 'Статистика', 'nav.scan': 'Отметиться',
  'nav.my': 'Моя посещаемость', 'nav.manage': 'Управление', 'nav.logout': 'Выйти',
  'manage.users': 'Пользователи', 'manage.groups': 'Группы', 'manage.subjects': 'Дисциплины', 'manage.teachers': 'Преподаватели', 'manage.teacherCreate': 'Добавить преподавателя',
  'manage.buildings': 'Корпуса (геозоны)', 'manage.rooms': 'Аудитории', 'manage.lessons': 'Расписание',
  'common.save': 'Сохранить', 'common.cancel': 'Отмена', 'common.add': 'Добавить', 'common.edit': 'Изменить', 'common.delete': 'Удалить',
  'common.confirmDelete': 'Удалить запись?', 'common.loading': 'Загрузка…', 'common.empty': 'Нет данных',
  'common.search': 'Поиск', 'common.copy': 'Копировать', 'common.copied': 'Скопировано', 'common.all': 'Все', 'common.open': 'Открыть',
  'status.PRESENT': 'Присутствовал', 'status.LATE': 'Опоздал', 'status.ABSENT': 'Отсутствовал', 'status.PENDING': 'Ожидается',
  'type.LECTURE': 'Лекция', 'type.PRACTICE': 'Практика', 'type.LABORATORY': 'Лабораторная',
  's.title': 'Запуск сессии отметки', 's.lesson': 'Занятие (предмет · группа)', 's.room': 'Аудитория', 's.type': 'Тип занятия',
  's.duration': 'Срок действия QR, мин', 's.window': 'Обновление токена, сек', 's.radius': 'Допустимый радиус, м',
  's.late': 'Порог опоздания, мин', 's.startBtn': 'Запустить сессию', 's.noLessons': 'За вами не закреплено занятий',
  's.active': 'Активные сессии', 's.live': 'Идёт отметка', 's.closed': 'Сессия закрыта', 's.timeLeft': 'QR действует',
  's.rotates': 'Новый токен через', 's.scanHint': 'Студенты сканируют QR в приложении. Скриншот устаревает за {n} сек.',
  's.code': 'Код для ручного ввода', 's.enlarge': 'Увеличить QR-код', 's.end': 'Завершить сессию',
  's.confirmEnd': 'Завершить сессию? Не отметившиеся получат статус «Отсутствовал».', 's.roster': 'Список студентов',
  's.student': 'Студент', 's.marked': 'Время отметки', 's.distance': 'Расстояние', 's.manualMark': 'вручную',
  's.setStatus': 'Изменить статус', 's.startedAt': 'Начало', 's.offline': 'Нет связи, переподключение…', 's.geozone': 'Геозона',
  'h.title': 'Ведомости посещаемости',
  'col.date': 'Дата', 'col.time': 'Время', 'col.group': 'Группа', 'col.subject': 'Дисциплина', 'col.sessionType': 'Тип занятия', 'col.room': 'Аудитория', 'col.student': 'Студент',
  'col.status': 'Статус', 'col.distance': 'Расстояние, м', 'col.manual': 'Вручную',
  'st.title': 'Аналитика посещаемости', 'st.overall': 'Общая посещаемость', 'st.trend': 'Динамика посещаемости, %', 'st.day': 'По дням',
  'st.week': 'По неделям', 'st.pie': 'Распределение статусов', 'st.groups': 'Рейтинг групп', 'st.risk': 'Студенты в зоне риска (<75%)',
  'st.noRisk': 'Студентов в зоне риска нет', 'st.from': 'С', 'st.to': 'По', 'st.records': 'Записей', 'st.bySessionType': 'По типам занятий',
  'sc.title': 'Отметка на занятии', 'sc.camera': 'Сканировать QR', 'sc.startCam': 'Включить камеру', 'sc.stopCam': 'Остановить',
  'sc.cameraError': 'Нет доступа к камере. Проверьте разрешение или введите код вручную.',
  'sc.manual': 'Ввести код вручную', 'sc.submit': 'Отметиться', 'sc.gps': 'Геолокация', 'sc.gpsCheck': 'Проверить позицию',
  'sc.activeClasses': 'Сейчас идёт отметка', 'sc.noActive': 'Сейчас у вашей группы нет активных отметок',
  'sc.distanceTo': 'До аудитории: {d} м (допустимо: {r} м)', 'sc.inZone': 'Вы в зоне', 'sc.outZone': 'Вне зоны',
  'sc.marked': 'Посещение отмечено', 'sc.alreadyMarked': 'Отмечено', 'sc.demo': 'Демо-GPS (для проверки на ПК)',
  'sc.demoOff': 'Выкл.', 'sc.demoIn': 'В аудитории', 'sc.demoOut': 'Далеко', 'sc.gettingGps': 'Определяем позицию…', 'sc.accuracy': 'Точность ±{a} м',
  'my.title': 'Моя посещаемость', 'my.overall': 'Общий показатель', 'my.perSubject': 'По дисциплинам', 'my.history': 'История отметок',
  'my.warn': 'Ниже 75% — риск недопуска',
  'ex.xlsx': 'Excel (.xlsx)', 'ex.csv': 'CSV', 'ex.pdf': 'PDF / Печать', 'ex.title': 'Ведомость посещаемости',
  'ex.generated': 'Сформировано', 'ex.teacher': 'Подпись преподавателя', 'ex.export': 'Экспорт',
  'f.email': 'Email', 'f.fullName': 'ФИО', 'f.role': 'Роль', 'f.group': 'Группа', 'f.password': 'Пароль',
  'f.passwordKeep': '(пусто — без изменений)', 'f.name': 'Название', 'f.lat': 'Широта (lat)', 'f.lng': 'Долгота (lng)', 'f.radius': 'Радиус, м',
  'f.building': 'Корпус', 'f.subject': 'Дисциплина', 'f.teacher': 'Преподаватель', 'f.room': 'Аудитория', 'f.weekday': 'День недели',
  'f.start': 'Начало', 'f.end': 'Конец', 'f.useMyLocation': 'Моё местоположение',
  'wd.1': 'Понедельник', 'wd.2': 'Вторник', 'wd.3': 'Среда', 'wd.4': 'Четверг', 'wd.5': 'Пятница', 'wd.6': 'Суббота', 'wd.7': 'Воскресенье',
  'err.INVALID_CREDENTIALS': 'Неверный email или пароль', 'err.UNAUTHORIZED': 'Сессия истекла, войдите снова',
  'err.FORBIDDEN': 'Недостаточно прав', 'err.QR_INVALID': 'QR-код недействителен', 'err.QR_EXPIRED': 'QR-код устарел. Отсканируйте актуальный с экрана',
  'err.SESSION_CLOSED': 'Сессия отметки закрыта', 'err.NOT_IN_GROUP': 'Это занятие не для вашей группы',
  'err.ALREADY_MARKED': 'Вы уже отмечены на этом занятии',
  'err.GPS_INACCURATE': 'Низкая точность GPS (±{a} м). Выйдите на открытое место и повторите',
  'err.TOO_FAR': 'Вы слишком далеко от аудитории: {d} м (допустимо {r} м). Регистрация заблокирована',
  'err.SESSION_ALREADY_ACTIVE': 'Для этого занятия сессия уже запущена',
  'err.IN_USE': 'Запись связана с другими данными — удалить нельзя', 'err.EMAIL_TAKEN': 'Этот email уже занят',
  'err.VALIDATION': 'Проверьте поля формы', 'err.NETWORK': 'Нет связи с сервером', 'err.NETWORK_TIMEOUT': 'Сервер не ответил. Проверьте сеть и PostgreSQL и повторите попытку', 'err.DATABASE_UNAVAILABLE': 'База данных недоступна. Проверьте Docker/PostgreSQL', 'err.GROUP_NOT_FOUND': 'Группа не найдена', 'err.STUDENT_NOT_AVAILABLE': 'Нельзя добавить этого студента в группу', 'err.CURATOR_MUST_BE_TEACHER': 'Назначьте куратором преподавателя', 'err.NOT_FOUND': 'Не найдено',
  'err.TOO_MANY_ATTEMPTS': 'Слишком много попыток. Повторите через минуту', 'err.CANNOT_DELETE_SELF': 'Нельзя удалить самого себя',
  'err.GPS_DENIED': 'Нет разрешения на геолокацию', 'err.GPS_UNAVAILABLE': 'Не удалось определить позицию', 'err.GENERIC': 'Произошла ошибка',
};

const en: Record<Key, string> = {
  'app.name': 'Digital Attendance',
  'app.univ': 'Korkyt Ata Kyzylorda University',
  'app.tagline': 'Student attendance control system',
  'login.title': 'Sign in', 'login.email': 'Email', 'login.password': 'Password', 'login.submit': 'Sign in',
  'login.register': 'Register', 'login.loginTab': 'Sign in', 'login.registerHint': 'Create a student account',
  'settings.title': 'Server address', 'settings.url': 'API server URL', 'settings.save': 'Save', 'settings.reset': 'Reset',
  'f.firstName': 'First name', 'f.lastName': 'Last name', 'f.phone': 'Phone number', 'f.noGroup': 'No group', 'f.curator': 'Curator',
  'nav.curator': 'My groups', 'curator.title': 'Groups you curate', 'curator.group': 'Group', 'curator.student': 'Student',
  'curator.addStudent': 'Add student to group', 'curator.empty': 'No groups are assigned to you as curator',
  'role.ADMIN': 'Administrator (Dean’s office)', 'role.TEACHER': 'Teacher', 'role.STUDENT': 'Student',
  'nav.session': 'Start class', 'nav.history': 'Sheets', 'nav.stats': 'Analytics', 'nav.scan': 'Check in',
  'nav.my': 'My attendance', 'nav.manage': 'Manage', 'nav.logout': 'Sign out',
  'manage.users': 'Users', 'manage.groups': 'Groups', 'manage.subjects': 'Subjects', 'manage.teachers': 'Teachers', 'manage.teacherCreate': 'Add a teacher',
  'manage.buildings': 'Buildings (geofences)', 'manage.rooms': 'Rooms', 'manage.lessons': 'Schedule',
  'common.save': 'Save', 'common.cancel': 'Cancel', 'common.add': 'Add', 'common.edit': 'Edit', 'common.delete': 'Delete',
  'common.confirmDelete': 'Delete this record?', 'common.loading': 'Loading…', 'common.empty': 'No data',
  'common.search': 'Search', 'common.copy': 'Copy', 'common.copied': 'Copied', 'common.all': 'All', 'common.open': 'Open',
  'status.PRESENT': 'Present', 'status.LATE': 'Late', 'status.ABSENT': 'Absent', 'status.PENDING': 'Pending',
  'type.LECTURE': 'Lecture', 'type.PRACTICE': 'Practice', 'type.LABORATORY': 'Laboratory',
  's.title': 'Start an attendance session', 's.lesson': 'Class (subject · group)', 's.room': 'Room', 's.type': 'Class type',
  's.duration': 'QR lifetime, min', 's.window': 'Token refresh, sec', 's.radius': 'Allowed radius, m',
  's.late': 'Late after, min', 's.startBtn': 'Start session', 's.noLessons': 'No classes are assigned to you',
  's.active': 'Active sessions', 's.live': 'Live', 's.closed': 'Session closed', 's.timeLeft': 'QR valid for',
  's.rotates': 'New token in', 's.scanHint': 'Students scan the QR in the app. A screenshot goes stale within {n} s.',
  's.code': 'Code for manual entry', 's.enlarge': 'Enlarge QR code', 's.end': 'End session',
  's.confirmEnd': 'End the session? Students who have not checked in will be marked absent.', 's.roster': 'Roster',
  's.student': 'Student', 's.marked': 'Checked in at', 's.distance': 'Distance', 's.manualMark': 'manual',
  's.setStatus': 'Change status', 's.startedAt': 'Started', 's.offline': 'Offline, reconnecting…', 's.geozone': 'Geofence',
  'h.title': 'Attendance sheets',
  'col.date': 'Date', 'col.time': 'Time', 'col.group': 'Group', 'col.subject': 'Subject', 'col.sessionType': 'Class type', 'col.room': 'Room', 'col.student': 'Student',
  'col.status': 'Status', 'col.distance': 'Distance, m', 'col.manual': 'Manual',
  'st.title': 'Attendance analytics', 'st.overall': 'Overall attendance', 'st.trend': 'Attendance trend, %', 'st.day': 'Daily',
  'st.week': 'Weekly', 'st.pie': 'Status breakdown', 'st.groups': 'Group ranking', 'st.risk': 'At-risk students (<75%)',
  'st.noRisk': 'No students at risk', 'st.from': 'From', 'st.to': 'To', 'st.records': 'Records', 'st.bySessionType': 'By class type',
  'sc.title': 'Class check-in', 'sc.camera': 'Scan QR', 'sc.startCam': 'Start camera', 'sc.stopCam': 'Stop',
  'sc.cameraError': 'Camera unavailable. Check permissions or enter the code manually.',
  'sc.manual': 'Enter code manually', 'sc.submit': 'Check in', 'sc.gps': 'Location', 'sc.gpsCheck': 'Check my position',
  'sc.activeClasses': 'Open check-ins now', 'sc.noActive': 'No open check-ins for your group right now',
  'sc.distanceTo': 'To the classroom: {d} m (allowed: {r} m)', 'sc.inZone': 'In the zone', 'sc.outZone': 'Out of zone',
  'sc.marked': 'Attendance recorded', 'sc.alreadyMarked': 'Checked in', 'sc.demo': 'Demo GPS (for testing on PC)',
  'sc.demoOff': 'Off', 'sc.demoIn': 'In classroom', 'sc.demoOut': 'Far away', 'sc.gettingGps': 'Getting position…', 'sc.accuracy': 'Accuracy ±{a} m',
  'my.title': 'My attendance', 'my.overall': 'Overall', 'my.perSubject': 'By subject', 'my.history': 'Check-in history',
  'my.warn': 'Below 75% — at risk of exclusion',
  'ex.xlsx': 'Excel (.xlsx)', 'ex.csv': 'CSV', 'ex.pdf': 'PDF / Print', 'ex.title': 'Attendance sheet',
  'ex.generated': 'Generated', 'ex.teacher': 'Teacher’s signature', 'ex.export': 'Export',
  'f.email': 'Email', 'f.fullName': 'Full name', 'f.role': 'Role', 'f.group': 'Group', 'f.password': 'Password',
  'f.passwordKeep': '(blank = unchanged)', 'f.name': 'Name', 'f.lat': 'Latitude', 'f.lng': 'Longitude', 'f.radius': 'Radius, m',
  'f.building': 'Building', 'f.subject': 'Subject', 'f.teacher': 'Teacher', 'f.room': 'Room', 'f.weekday': 'Weekday',
  'f.start': 'Start', 'f.end': 'End', 'f.useMyLocation': 'Use my location',
  'wd.1': 'Monday', 'wd.2': 'Tuesday', 'wd.3': 'Wednesday', 'wd.4': 'Thursday', 'wd.5': 'Friday', 'wd.6': 'Saturday', 'wd.7': 'Sunday',
  'err.INVALID_CREDENTIALS': 'Wrong email or password', 'err.UNAUTHORIZED': 'Session expired, sign in again',
  'err.FORBIDDEN': 'Access denied', 'err.QR_INVALID': 'Invalid QR code', 'err.QR_EXPIRED': 'QR code expired. Scan the current one on screen',
  'err.SESSION_CLOSED': 'The attendance session is closed', 'err.NOT_IN_GROUP': 'This class is not for your group',
  'err.ALREADY_MARKED': 'You are already checked in for this class',
  'err.GPS_INACCURATE': 'GPS accuracy is too low (±{a} m). Move to an open area and retry',
  'err.TOO_FAR': 'You are too far from the classroom: {d} m (allowed {r} m). Check-in blocked',
  'err.SESSION_ALREADY_ACTIVE': 'A session is already running for this class',
  'err.IN_USE': 'This record is referenced elsewhere and cannot be deleted', 'err.EMAIL_TAKEN': 'This email is already taken',
  'err.VALIDATION': 'Please check the form fields', 'err.NETWORK': 'Cannot reach the server', 'err.NETWORK_TIMEOUT': 'The server did not respond. Check the network and PostgreSQL, then retry', 'err.DATABASE_UNAVAILABLE': 'Database is unavailable. Check Docker/PostgreSQL', 'err.GROUP_NOT_FOUND': 'Group not found', 'err.STUDENT_NOT_AVAILABLE': 'This student cannot be added to the group', 'err.CURATOR_MUST_BE_TEACHER': 'Choose a teacher as curator', 'err.NOT_FOUND': 'Not found',
  'err.TOO_MANY_ATTEMPTS': 'Too many attempts. Try again in a minute', 'err.CANNOT_DELETE_SELF': 'You cannot delete yourself',
  'err.GPS_DENIED': 'Location permission denied', 'err.GPS_UNAVAILABLE': 'Could not get your position', 'err.GENERIC': 'Something went wrong',
};

const dict: Record<Lang, Record<Key, string>> = { kk, ru, en };
export type TKey = Key;
export type TFn = (key: Key, vars?: Record<string, string | number>) => string;

interface Ctx { lang: Lang; setLang: (l: Lang) => void; t: TFn }
const I18nContext = createContext<Ctx | null>(null);

const stored = (): Lang => {
  try { const v = localStorage.getItem('da_lang'); if (v === 'kk' || v === 'ru' || v === 'en') return v; } catch { /* ignore */ }
  return 'kk';
};

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(stored);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem('da_lang', l); } catch { /* ignore */ }
    document.documentElement.lang = l;
  }, []);
  const t = useCallback<TFn>((key, vars) => {
    let s = dict[lang][key] ?? dict.kk[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    return s;
  }, [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Ctx {
  const c = useContext(I18nContext);
  if (!c) throw new Error('I18nProvider missing');
  return c;
}

/** Текст ошибки API на текущем языке. */
export function errorText(t: TFn, e: unknown): string {
  const code = (e as { code?: string })?.code ?? '';
  const d = ((e as { details?: Record<string, unknown> })?.details ?? {}) as Record<string, unknown>;
  const direct = `err.${code}` as Key;
  const key: Key = direct in kk ? direct : code.endsWith('NOT_FOUND') ? 'err.NOT_FOUND' : 'err.GENERIC';
  return t(key, { d: String(d.distanceM ?? ''), r: String(d.radiusM ?? ''), a: String(d.accuracyM ?? '') });
}
