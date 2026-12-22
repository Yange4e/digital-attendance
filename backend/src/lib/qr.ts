import crypto from 'crypto';
import { AttSession } from '../types';

/**
 * Динамический токен QR: KA1.<sessionId>.<окно>.<подпись>.
 * Окно = floor(время / tokenWindowSec). Подпись — HMAC с секретом сессии,
 * поэтому токен нельзя подделать, а пересланный скриншот перестаёт работать
 * через 1–2 окна (≈ 20–40 с).
 */
const PREFIX = 'KA1';
const sign = (secret: string, sid: string, w: number) =>
  crypto.createHmac('sha256', secret).update(`${sid}.${w}`).digest('hex').slice(0, 12);

export const windowOf = (ms: number, sec: number) => Math.floor(ms / 1000 / sec);

export function makeToken(s: Pick<AttSession, 'id' | 'secret' | 'tokenWindowSec'>, now = Date.now()): string {
  const w = windowOf(now, s.tokenWindowSec);
  return `${PREFIX}.${s.id}.${w}.${sign(s.secret, s.id, w)}`;
}

export function rotatesInSec(s: Pick<AttSession, 'tokenWindowSec'>, now = Date.now()): number {
  const w = s.tokenWindowSec * 1000;
  return Math.max(0, Math.ceil((w - (now % w)) / 1000));
}

export function parseToken(raw: string): { sessionId: string; window: number; sig: string } | null {
  const parts = raw.trim().split('.');
  if (parts.length !== 4 || parts[0] !== PREFIX) return null;
  const window = Number(parts[2]);
  if (!Number.isInteger(window) || !parts[1] || !parts[3]) return null;
  return { sessionId: parts[1], window, sig: parts[3] };
}

export type TokenCheck = 'OK' | 'BAD_SIGNATURE' | 'EXPIRED';

/** Принимаются текущее и предыдущее окно (запас на задержку сети/сканирования). */
export function checkToken(s: AttSession, t: { window: number; sig: string }, now = Date.now()): TokenCheck {
  const expected = Buffer.from(sign(s.secret, s.id, t.window));
  const given = Buffer.from(t.sig);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return 'BAD_SIGNATURE';
  const cur = windowOf(now, s.tokenWindowSec);
  return t.window === cur || t.window === cur - 1 ? 'OK' : 'EXPIRED';
}
