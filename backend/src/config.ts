import 'dotenv/config';

const num = (v: string | undefined, d: number): number => {
  const n = Number(v);
  return v !== undefined && v !== '' && Number.isFinite(n) ? n : d;
};

export const config = {
  port: num(process.env.PORT, 4000),
  dataMode: (process.env.DATA_MODE === 'prisma' ? 'prisma' : 'memory') as 'memory' | 'prisma',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  gpsMaxAccuracyM: num(process.env.GPS_MAX_ACCURACY_M, 150),
  tzOffsetHours: num(process.env.TZ_OFFSET_HOURS, 5),
  defaults: {
    radiusM: num(process.env.DEFAULT_RADIUS_M, 80),
    lateAfterMin: num(process.env.DEFAULT_LATE_AFTER_MIN, 10),
    tokenWindowSec: num(process.env.DEFAULT_TOKEN_WINDOW_SEC, 20),
    durationMin: num(process.env.DEFAULT_DURATION_MIN, 15),
  },
};
