import { Maximize2, MapPin, Square, WifiOff, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import ExportButtons from '../components/ExportButtons';
import { ErrorNote, fmtDateTime, fmtTime, mmss, PageHeader, Spinner, StatusBadge } from '../components/ui';
import { useI18n } from '../i18n';
import { api, ApiError } from '../lib/api';
import { AttStatus, Row, SessionDetail } from '../lib/types';

function Ring({ value, label, size = 76 }: { value: number; label: string; size?: number }) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="5" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#548CFF" strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))} />
      </svg>
      <span className="absolute font-serif text-xl font-bold text-white">{label}</span>
    </div>
  );
}

export default function SessionLive() {
  const { id = '' } = useParams();
  const { t } = useI18n();
  const [d, setD] = useState<SessionDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [offline, setOffline] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [qrExpanded, setQrExpanded] = useState(false);
  const received = useRef(Date.now());
  const closed = useRef(false);

  const load = useCallback(async () => {
    try {
      const r = await api<SessionDetail>(`/sessions/${id}`);
      received.current = Date.now();
      closed.current = r.status === 'CLOSED';
      setD(r); setOffline(false); setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 0) setOffline(true); else setError(e);
    }
  }, [id]);

  useEffect(() => {
    void load();
    const poll = setInterval(() => { if (!closed.current) void load(); }, 2000);
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => { clearInterval(poll); clearInterval(tick); };
  }, [load]);

  if (error && !d) return <ErrorNote error={error} />;
  if (!d) return <Spinner />;

  const live = d.status === 'ACTIVE' && !!d.token;
  const elapsed = (now - received.current) / 1000;
  const expiresIn = Math.max(0, d.expiresInSec - elapsed);
  const w = d.tokenWindowSec;
  const rotates = (((d.rotatesInSec - elapsed) % w) + w) % w;

  const end = async () => {
    if (!window.confirm(t('s.confirmEnd'))) return;
    try { await api(`/sessions/${id}/end`, { method: 'POST' }); await load(); } catch (e) { setError(e); }
  };
  const setStatus = async (studentId: string, status: AttStatus) => {
    try { await api(`/sessions/${id}/manual`, { method: 'POST', body: { studentId, status } }); await load(); } catch (e) { setError(e); }
  };
  const date = new Date(d.startedAt).toLocaleDateString();
  const chips: Array<[AttStatus | null, number]> = [['PRESENT', d.counts.present], ['LATE', d.counts.late], ['ABSENT', d.counts.absent], [null, d.counts.pending]];

  return (
    <div>
      <PageHeader title={d.subject}>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${live ? 'bg-brand-50 text-ink' : 'bg-ink/5 text-ink/65'}`}>
          {live && <span className="h-2 w-2 animate-pulse rounded-full bg-ok" />}{live ? t('s.live') : t('s.closed')}
        </span>
      </PageHeader>
      <p className="-mt-3 mb-5 text-sm text-ink/65">{t(`type.${d.sessionType}`)} · {d.group} · {d.room} · {t('s.startedAt')}: {fmtDateTime(d.startedAt)}</p>
      {offline && <div className="mb-4 flex items-center gap-2 rounded-lg bg-ink/5 p-3 text-sm font-bold text-warn"><WifiOff className="h-4 w-4" />{t('s.offline')}</div>}
      <ErrorNote error={error} />

      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        {live && d.token && (
          <section className="space-y-4 rounded-2xl bg-ink p-5 text-white lg:self-start">
            <div className="mx-auto w-fit rounded-3xl bg-white p-4 shadow-glass"><QRCodeSVG value={d.token} size={256} level="M" marginSize={1} fgColor="#050505" /></div>
            <button className="btn-ghost w-full" onClick={() => setQrExpanded(true)}><Maximize2 className="h-4 w-4" />{t('s.enlarge')}</button>
            <div className="flex items-center justify-around">
              <div className="text-center"><Ring value={rotates / w} label={String(Math.ceil(rotates))} /><div className="mt-1 text-[11px] text-brand-200">{t('s.rotates')}</div></div>
              <div className="text-center"><div className="font-serif text-4xl font-bold tabular-nums">{mmss(expiresIn)}</div><div className="mt-1 text-[11px] text-brand-200">{t('s.timeLeft')}</div></div>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-brand-300 transition-all" style={{ width: `${(expiresIn / (d.durationMin * 60)) * 100}%` }} /></div>
            <p className="text-xs text-brand-200">{t('s.scanHint', { n: w * 2 })}</p>
            <div className="flex items-center gap-2 text-xs text-brand-200"><MapPin className="h-4 w-4 shrink-0" />{t('s.geozone')}: {d.building?.name} · {d.radiusM} m</div>
            <button className="btn w-full bg-white text-bad hover:bg-brand-50" onClick={() => void end()}><Square className="h-4 w-4" />{t('s.end')}</button>
          </section>
        )}

        <section className="min-w-0 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {chips.map(([st, n]) => (
              <div key={st ?? 'pending'} className="card flex items-center justify-between p-3"><StatusBadge status={st} /><span className="font-serif text-2xl font-bold">{n}</span></div>
            ))}
          </div>
          <div className="card divide-y divide-brand-100">
            <div className="px-4 py-3 text-sm font-bold">{t('s.roster')} · {d.group}</div>
            {d.roster.map((s) => (
              <div key={s.studentId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{s.fullName}</div>
                  <div className="text-xs text-ink/55">
                    {s.markedAt ? fmtTime(s.markedAt) : '—'}{s.distanceM != null ? ` · ${s.distanceM} m` : ''}{s.manual ? ` · ${t('s.manualMark')}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={s.status} />
                  <select aria-label={t('s.setStatus')} className="min-h-[40px] rounded-lg border border-brand-200 bg-white px-2 text-xs" value="" onChange={(e) => { if (e.target.value) void setStatus(s.studentId, e.target.value as AttStatus); }}>
                    <option value="">{t('s.setStatus')}</option>
                    {(['PRESENT', 'LATE', 'ABSENT'] as AttStatus[]).map((x) => <option key={x} value={x}>{t(`status.${x}`)}</option>)}
                  </select>
                </div>
              </div>
            ))}
          </div>
          <ExportButtons
            getRows={() => api<Row[]>(`/reports/rows?sessionId=${id}`)}
            meta={() => ({ title: t('ex.title'), lines: [`${d.subject} · ${t(`type.${d.sessionType}`)} · ${d.group} · ${d.room}`, `${t('col.date')}: ${date}`], filename: `attendance_${d.group}_${new Date(d.startedAt).toISOString().slice(0, 10)}` })}
          />
        </section>
      </div>
      {qrExpanded && d.token && <div className="glass-backdrop z-50" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setQrExpanded(false); }}>
        <section className="glass-panel relative flex w-full max-w-3xl flex-col items-center gap-6 p-5 sm:p-10" role="dialog" aria-modal="true" aria-label={t('s.enlarge')}>
          <button className="glass-icon absolute right-4 top-4" aria-label={t('common.cancel')} onClick={() => setQrExpanded(false)}><X className="h-5 w-5" /></button>
          <div className="text-center"><h2 className="font-serif text-2xl font-bold">{d.subject}</h2><p className="mt-1 text-sm text-ink/55">{t(`type.${d.sessionType}`)} · {d.group} · {d.room}</p></div>
          <div className="rounded-[28px] bg-white p-4 shadow-glass sm:p-6"><QRCodeSVG value={d.token} size={Math.min(560, Math.max(280, window.innerWidth * 0.68))} level="M" marginSize={1} fgColor="#050505" /></div>
          <div className="text-center text-sm text-ink/60">{t('s.timeLeft')}: <strong className="text-ink">{mmss(expiresIn)}</strong></div>
        </section>
      </div>}
    </div>
  );
}

