import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

const R = 6371008.8;
const rad = (d: number) => (d * Math.PI) / 180;

/** Расстояние по формуле Хаверсина, м (та же формула, что и на сервере — для предпросмотра). */
export function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

export interface Position { latitude: number; longitude: number; accuracy: number }
export class GeoError extends Error { constructor(public code: 'GPS_DENIED' | 'GPS_UNAVAILABLE') { super(code); } }

/** Нативный GPS через Capacitor на телефоне, navigator.geolocation в браузере. */
export async function getPosition(): Promise<Position> {
  try {
    if (Capacitor.isNativePlatform()) {
      const perm = await Geolocation.requestPermissions();
      if (perm.location === 'denied') throw new GeoError('GPS_DENIED');
      const p = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
      return { latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy };
    }
    return await new Promise<Position>((resolve, reject) => {
      if (!navigator.geolocation) return reject(new GeoError('GPS_UNAVAILABLE'));
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy }),
        (e) => reject(new GeoError(e.code === e.PERMISSION_DENIED ? 'GPS_DENIED' : 'GPS_UNAVAILABLE')),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
      );
    });
  } catch (e) {
    throw e instanceof GeoError ? e : new GeoError('GPS_UNAVAILABLE');
  }
}
