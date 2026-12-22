import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { config } from './config';
import { AppError } from './lib/errors';
import { createRoutes } from './routes';
import { Repository } from './types';

export function createApp(repo: Repository) {
  const app = express();
  app.disable('x-powered-by');
  const configuredOrigins = config.corsOrigin === '*' ? [] : config.corsOrigin.split(',').map((s) => s.trim()).filter(Boolean);
  const isLocalOrigin = (value: string) => {
    try {
      const url = new URL(value);
      const host = url.hostname.toLowerCase();
      if (!['http:', 'https:', 'capacitor:', 'ionic:'].includes(url.protocol)) return false;
      if (host === 'localhost' || host.endsWith('.localhost') || host === '127.0.0.1' || host === '::1') return true;
      const octets = host.split('.').map(Number);
      if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
      return octets[0] === 10 || (octets[0] === 192 && octets[1] === 168) || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31);
    } catch { return false; }
  };
  app.use(cors({ origin: (origin, callback) => {
    if (!origin || config.corsOrigin === '*' || configuredOrigins.includes(origin) || isLocalOrigin(origin)) callback(null, true);
    else callback(null, false);
  } }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', createRoutes(repo));
  app.use('/api', (_q, _s, next) => next(new AppError(404, 'NOT_FOUND')));
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) return res.status(err.status).json({ error: err.code, details: err.details });
    if (err instanceof ZodError) return res.status(400).json({ error: 'VALIDATION', details: { issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) } });
    const dbErr = err as { code?: string; name?: string; message?: string };
    if (['P1001', 'P1002', 'P1017', 'ECONNREFUSED'].includes(dbErr?.code ?? '') ||
        dbErr?.name === 'PrismaClientInitializationError' || /Can't reach database server|connection refused/i.test(dbErr?.message ?? '')) {
      return res.status(503).json({ error: 'DATABASE_UNAVAILABLE', details: { message: 'PostgreSQL is unavailable. Check Docker Compose and DATABASE_URL.' } });
    }
    if (dbErr?.code === 'P2002') return res.status(409).json({ error: 'CONFLICT' });
    if (dbErr?.code === 'P2003') return res.status(409).json({ error: 'IN_USE' });
    console.error(err);
    return res.status(500).json({ error: 'INTERNAL' });
  });
  return app;
}
