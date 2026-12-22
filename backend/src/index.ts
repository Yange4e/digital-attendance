import { createApp } from './app';
import { config } from './config';
import { createRepository } from './repositories';
import { makeSessionService } from './services/sessions';

const repo = createRepository();
const app = createApp(repo);
const sessions = makeSessionService(repo);

// каждые 10 с закрываем просроченные сессии и проставляем «Қатыспады»
setInterval(() => { sessions.sweep().catch((e) => console.error('sweep failed', e)); }, 10000);

app.listen(config.port, '0.0.0.0', () => {
  console.log(`Digital Attendance API → http://localhost:${config.port}/api/health`);
  if (config.jwtSecret.startsWith('dev-only')) console.warn('[!] JWT_SECRET не задан: используется небезопасный ключ для разработки');
});
