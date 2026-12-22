import { config } from '../config';

const shift = (d: Date) => new Date(d.getTime() + config.tzOffsetHours * 3600000);
export const localDate = (d: Date) => shift(d).toISOString().slice(0, 10);
export const localTime = (d: Date) => shift(d).toISOString().slice(11, 16);
export const mondayOf = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
