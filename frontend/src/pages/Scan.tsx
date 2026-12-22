import { CheckCircle2, Crosshair, KeyRound, MapPin } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import QrScanner from '../components/QrScanner';
import { ErrorNote, Field, PageHeader, StatusBadge, useLoad } from '../components/ui';
import { useI18n } from '../i18n';
import { api } from '../lib/api';
import { getPosition, haversine, Position } from '../lib/geo';
import { ActiveClass, MarkResult } from '../lib/types';

type Demo = 'off' | 'in' | 'out';
const DEMO_ENABLED = import.meta.env.VITE_DEMO_MODE === 'true';

export default function Scan() {
  const { t } = useI18n();
  const active = useLoad(() => api<ActiveClass[]>('/attendance/active'), []);
  const [pos, setPos] = useState<Position | null>(null);
  const [demo, setDemo] = useState<Demo>('off');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [result, setResult] = useState<MarkResult | null>(null);
  const [error, setError] = useState<unknown>(null);
  const reloadActive = active.reload;
  const classes = active.data ?? [];

  useEffect(() => {
    const id = setInterval(reloadActive, 10000);
    return () => clearInterval(id);
  }, [reloadActive]);

  const currentPos = useCallback(async (): Promise<Position> => {
    if (demo !== 'off') {
      const c = classes[0];
      if (!c) throw Object.assign(new Error('GPS_UNAVAILABLE'), { code: 'GPS_UNAVAILABLE' });
      return { latitude: c.latitude + (demo === 'out' ? 0.02 : 0.00005), longitude: c.longitude, accuracy: 5 };
    }
    return getPosition();
  }, [demo, classes]);

  const checkPosition = async () => {
    setGpsBusy(true); setError(null);
    try { setPos(await currentPos()); } catch (e) { setError(e); } finally { setGpsBusy(false); }
  };

  const submit = async (raw: string) => {
    if (!raw.trim()) return;
    setBusy(true); setError(null); setResult(null);
    try {
      const p = await currentPos();
      setPos(p);
      const r = await api<MarkResult>('/attendance/mark', { method: 'POST', body: { token: raw.trim(), latitude: p.latitude, longitude: p.longitude, accuracy: p.accuracy } });
      setResult(r); setCode(''); reloadActive();
    } catch (e) { setError(e); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <PageHeader title={t('sc.title')} />

      <div aria-live="polite" className="space-y-3">
        {result && (
          <div className="card border-brand-200 bg-brand-50 p-4">
            <div className="flex items-center gap-2 font-bold text-ok"><CheckCircle2 className="h-5 w-5" />{t('sc.marked')}</div>
            <div className="mt-2 text-sm">{result.subject} · {t(`type.${result.sessionType}`)} · {result.room}</div>
            <div className="mt-2 flex items-center gap-3 text-sm"><StatusBadge status={result.status} /><span className="text-ink/65">{result.distanceM} m / {result.radiusM} m</span></div>
          </div>
        )}
        <ErrorNote error={error} />
      </div>

      <section className="card space-y-4 p-4">
        <QrScanner disabled={busy} onResult={(text) => void submit(text)} />
        <details className="group rounded-lg border border-brand-100 p-3">
          <summary className="flex min-h-[32px] cursor-pointer items-center gap-2 text-sm font-bold text-brand-700"><KeyRound className="h-4 w-4" />{t('sc.manual')}</summary>
          <div className="mt-3 flex gap-2">
            <input className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="KA1.…" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
            <button className="btn-primary shrink-0" disabled={busy || !code.trim()} onClick={() => void submit(code)}>{t('sc.submit')}</button>
          </div>
        </details>
      </section>

      <section className="card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold"><MapPin className="h-4 w-4 text-brand-600" />{t('sc.gps')}</h2>
          <button className="btn-ghost" disabled={gpsBusy} onClick={() => void checkPosition()}><Crosshair className="h-4 w-4" />{gpsBusy ? t('sc.gettingGps') : t('sc.gpsCheck')}</button>
        </div>
        {pos && <p className="text-xs text-ink/55">{pos.latitude.toFixed(5)}, {pos.longitude.toFixed(5)} · {t('sc.accuracy', { a: Math.round(pos.accuracy) })}</p>}

        {DEMO_ENABLED && (
          <Field label={t('sc.demo')}>
            <div className="inline-flex rounded-lg bg-brand-50 p-0.5 text-xs font-bold">
              {([['off', 'sc.demoOff'], ['in', 'sc.demoIn'], ['out', 'sc.demoOut']] as const).map(([k, label]) => (
                <button key={k} onClick={() => { setDemo(k); setPos(null); }} className={`min-h-[36px] rounded-md px-3 ${demo === k ? 'bg-white text-brand-800 shadow-sm' : 'text-brand-700'}`}>{t(label)}</button>
              ))}
            </div>
          </Field>
        )}

        <h3 className="pt-2 text-sm font-bold">{t('sc.activeClasses')}</h3>
        {classes.length === 0 ? <p className="text-sm text-ink/55">{t('sc.noActive')}</p> : classes.map((c) => {
          const dist = pos ? Math.round(haversine(pos.latitude, pos.longitude, c.latitude, c.longitude)) : null;
          const inside = dist !== null && dist <= c.radiusM;
          return (
              <div key={c.sessionId} className="rounded-lg border border-brand-100 p-3">
              <div className="flex items-start justify-between gap-2">
                <div><div className="text-sm font-bold">{c.subject} · {t(`type.${c.sessionType}`)}</div><div className="text-xs text-ink/55">{c.building} · {c.room}</div></div>
                {c.alreadyMarked && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-ok">{t('sc.alreadyMarked')}</span>}
              </div>
              {dist !== null && (
                <div className={`mt-2 text-sm font-bold ${inside ? 'text-ok' : 'text-bad'}`}>
                  {inside ? t('sc.inZone') : t('sc.outZone')} — <span className="font-normal">{t('sc.distanceTo', { d: dist, r: c.radiusM })}</span>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}

