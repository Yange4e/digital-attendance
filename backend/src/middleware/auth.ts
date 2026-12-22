import { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/errors';
import { makeAuthService } from '../services/auth';
import { Role, User } from '../types';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express { interface Request { user?: User } }
}

export const handler = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => { fn(req, res).then((data) => { if (!res.headersSent) res.json(data); }).catch(next); };

export const authenticate = (auth: ReturnType<typeof makeAuthService>) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const h = req.headers.authorization ?? '';
      if (!h.startsWith('Bearer ')) throw new AppError(401, 'UNAUTHORIZED');
      req.user = await auth.verify(h.slice(7));
      next();
    } catch (e) { next(e); }
  };

export const requireRole = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) =>
  !req.user || !roles.includes(req.user.role) ? next(new AppError(403, 'FORBIDDEN')) : next();

export const me = (req: Request): User => { if (!req.user) throw new AppError(401, 'UNAUTHORIZED'); return req.user; };
