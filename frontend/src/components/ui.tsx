import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { errorText, useI18n } from '../i18n';
import { AttStatus } from '../lib/types';

const BADGE: Record<AttStatus | 'PENDING', string> = {
  PRESENT: 'bg-brand-50 text-ink ring-brand-200',
  LATE: 'bg-ink/5 text-ink/70 ring-ink/10',
  ABSENT: 'bg-brand-100 text-ink ring-brand-200',
  PENDING: 'bg-white/65 text-ink/50 ring-ink/10',
};

export function StatusBadge({ status }: { status: AttStatus | null }) {
  const { t } = useI18n();
  const s = status ?? 'PENDING';
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset ${BADGE[s]}`}>{t(`status.${s}`)}</span>;
}

export const Spinner = () => <div className="flex justify-center p-8 text-brand-500"><Loader2 className="h-6 w-6 animate-spin" aria-label="loading" /></div>;

export function ErrorNote({ error }: { error: unknown }) {
  const { t } = useI18n();
  if (!error) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-2xl border border-brand-200 bg-brand-50 p-3 text-sm text-ink">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{errorText(t, error)}</span>
    </div>
  );
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold leading-tight text-ink md:text-3xl">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}</label>;
}

export function Stat({ label, value, tone = 'text-ink' }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-bold uppercase tracking-wide text-brand-700">{label}</div>
      <div className={`mt-1 font-serif text-3xl font-bold ${tone}`}>{value}</div>
    </div>
  );
}

export const pctTone = (p: number) => (p >= 90 ? 'text-ok' : p >= 75 ? 'text-warn' : 'text-bad');
export const pctBar = (p: number) => (p >= 90 ? 'bg-ok' : p >= 75 ? 'bg-warn' : 'bg-bad');

/** Загрузка данных с возможностью перезагрузки. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => {
    let alive = true;
    setLoading(true);
    fnRef.current()
      .then((d) => { if (alive) { setData(d); setError(null); } })
      .catch((e) => { if (alive) setError(e); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  const reload = useCallback(() => setTick((x) => x + 1), []);
  return { data, error, loading, reload };
}

export const fmtDateTime = (iso: string | null) => (iso ? new Date(iso).toLocaleString([], { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtTime = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—');
export const mmss = (sec: number) => `${Math.floor(Math.max(0, sec) / 60)}:${String(Math.max(0, Math.floor(sec)) % 60).padStart(2, '0')}`;
