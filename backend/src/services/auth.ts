import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { AppError } from '../lib/errors';
import { Repository, User } from '../types';

export function publicUser(u: User, groupName?: string | null) {
  return { id: u.id, email: u.email, fullName: u.fullName, firstName: u.firstName, lastName: u.lastName, phone: u.phone, role: u.role, groupId: u.groupId, groupName: groupName ?? null };
}

export function makeAuthService(repo: Repository) {
  return {
    async groups() {
      return (await repo.groups.list()).map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
    },
    async register(input: { firstName: string; lastName: string; phone: string; email: string; password: string; groupId: string | null }) {
      const email = input.email.trim().toLowerCase();
      if (await repo.findUserByEmail(email)) throw new AppError(409, 'EMAIL_TAKEN');
      if (input.groupId && !(await repo.groups.get(input.groupId))) throw new AppError(400, 'GROUP_NOT_FOUND');
      const firstName = input.firstName.trim();
      const lastName = input.lastName.trim();
      const user = await repo.users.create({
        email, passwordHash: await bcrypt.hash(input.password, 10), firstName, lastName,
        fullName: `${firstName} ${lastName}`.trim(), phone: input.phone.trim(), role: 'STUDENT', groupId: input.groupId,
      });
      return this.issue(user);
    },
    async issue(user: User) {
      const token = jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
        expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
      });
      return { token, user: await this.profile(user) };
    },
    async login(email: string, password: string) {
      const user = await repo.findUserByEmail(email);
      // одинаковая ошибка для неверного email и пароля
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new AppError(401, 'INVALID_CREDENTIALS');
      return this.issue(user);
    },
    async profile(user: User) {
      const group = user.groupId ? await repo.groups.get(user.groupId) : null;
      return publicUser(user, group?.name);
    },
    async verify(token: string): Promise<User> {
      try {
        const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
        const user = payload.sub ? await repo.users.get(String(payload.sub)) : null;
        if (!user) throw new Error('no user');
        return user;
      } catch {
        throw new AppError(401, 'UNAUTHORIZED');
      }
    },
  };
}
