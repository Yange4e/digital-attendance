import { Play, Radio } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorNote, Field, PageHeader, Spinner, useLoad } from '../components/ui';
import { useI18n } from '../i18n';
import { api, ApiError } from '../lib/api';
import { Lookup, SessionSummary, SessionType } from '../lib/types';

export default function SessionStart() {
  const { t } = useI18n();
  const nav = useNavigate();
  const lk = useLoad(() => api<Lookup>('/lookup'), []);
  const sessions = useLoad(() => api<SessionSummary[]>('/sessions'), []);
  const [lessonId, setLessonId] = useState('');
  const [sessionType, setSessionType] = useState<SessionType>('LECTURE');
  const [roomId, setRoomId] = useState('');
  const [durationMin, setDuration] = useState(15);
  const [tokenWindowSec, setWindow] = useState(20);
  const [radiusM, setRadius] = useState(80);
  const [lateAfterMin, setLate] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const lookup = lk.data;
  const lesson = useMemo(() => lookup?.lessons.find((l) => l.id === lessonId), [lookup, lessonId]);

  useEffect(() => { if (lookup && !lessonId && lookup.lessons[0]) setLessonId(lookup.lessons[0].id); }, [lookup, lessonId]);
  useEffect(() => { if (lesson) setRoomId(lesson.roomId); }, [lesson]);
  useEffect(() => {
    // радиус по умолчанию — из геозоны выбранного корпуса
    const room = lookup?.rooms.find((r) => r.id === roomId);
    const b = lookup?.buildings.find((x) => x.id === room?.buildingId);
    if (b) setRadius(b.radiusM);
  }, [lookup, roomId]);

  const start = async () => {
    setBusy(true); setError(null);
    try {
      const r = await api<{ id: string }>('/sessions', { method: 'POST', body: { lessonId, sessionType, roomId, durationMin, tokenWindowSec, radiusM, lateAfterMin } });
      nav(`/session/${r.id}`);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'SESSION_ALREADY_ACTIVE' && typeof e.details?.sessionId === 'string') nav(`/session/${e.details.sessionId}`);
      else { setError(e); setBusy(false); }
    }
  };

  if (lk.loading) return <Spinner />;
  const active = (sessions.data ?? []).filter((s) => s.status === 'ACTIVE');
  const num = (set: (n: number) => void) => (e: React.ChangeEvent<HTMLInputElement>) => set(Number(e.target.value));

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t('s.title')} />
      {active.length > 0 && (
        <div className="card mb-5 p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-ok"><Radio className="h-4 w-4" />{t('s.active')}</div>
          <div className="grid gap-2">
            {active.map((s) => (
              <Link key={s.id} to={`/session/${s.id}`} className="flex min-h-[44px] items-center justify-between rounded-lg bg-brand-50 px-3 py-2 text-sm font-bold text-ok hover:bg-brand-100">
              <span>{s.subject} · {t(`type.${s.sessionType}`)} · {s.group} · {s.room}</span><span>{t('common.open')} →</span>
              </Link>
            ))}
          </div>
        </div>
      )}
      {lk.error ? <ErrorNote error={lk.error} /> : !lookup || lookup.lessons.length === 0 ? (
        <div className="card p-6 text-center text-ink/55">{t('s.noLessons')}</div>
      ) : (
        <div className="card space-y-4 p-5">
          <Field label={t('s.lesson')}>
            <select className="input" value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
              {lookup.lessons.map((l) => <option key={l.id} value={l.id}>{t(`wd.${l.weekday}` as 'wd.1')} {l.startTime} · {l.subject} · {l.group}</option>)}
            </select>
          </Field>
          <Field label={t('s.type')}>
            <select className="input" value={sessionType} onChange={(e) => setSessionType(e.target.value as SessionType)}>
              {(['LECTURE', 'PRACTICE', 'LABORATORY'] as SessionType[]).map((kind) => <option key={kind} value={kind}>{t(`type.${kind}`)}</option>)}
            </select>
          </Field>
          <Field label={t('s.room')}>
            <select className="input" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
              {lookup.rooms.map((r) => <option key={r.id} value={r.id}>{lookup.buildings.find((b) => b.id === r.buildingId)?.name} — {r.name}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label={t('s.duration')}><input className="input" type="number" min={1} max={120} value={durationMin} onChange={num(setDuration)} /></Field>
            <Field label={t('s.window')}><input className="input" type="number" min={10} max={60} value={tokenWindowSec} onChange={num(setWindow)} /></Field>
            <Field label={t('s.radius')}><input className="input" type="number" min={10} max={1000} value={radiusM} onChange={num(setRadius)} /></Field>
            <Field label={t('s.late')}><input className="input" type="number" min={0} max={120} value={lateAfterMin} onChange={num(setLate)} /></Field>
          </div>
          <ErrorNote error={error} />
          <button className="btn-primary w-full" disabled={busy || !lessonId} onClick={() => void start()}><Play className="h-4 w-4" />{t('s.startBtn')}</button>
        </div>
      )}
    </div>
  );
}

