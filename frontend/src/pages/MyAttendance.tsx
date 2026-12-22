import { AlertTriangle } from 'lucide-react';
import { ErrorNote, PageHeader, pctBar, pctTone, Spinner, Stat, StatusBadge, useLoad } from '../components/ui';
import { useI18n } from '../i18n';
import { api } from '../lib/api';
import { MyStats } from '../lib/types';

export default function MyAttendance() {
  const { t } = useI18n();
  const { data, error, loading } = useLoad(() => api<MyStats>('/attendance/me'), []);
  if (loading) return <Spinner />;
  if (error || !data) return <ErrorNote error={error} />;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title={t('my.title')} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={t('my.overall')} value={`${data.overall.percent}%`} tone={pctTone(data.overall.percent)} />
        <Stat label={t('status.PRESENT')} value={data.overall.present} tone="text-ok" />
        <Stat label={t('status.LATE')} value={data.overall.late} tone="text-warn" />
        <Stat label={t('status.ABSENT')} value={data.overall.absent} tone="text-bad" />
      </div>

      <section className="card p-4">
        <h2 className="mb-3 text-base font-bold">{t('my.perSubject')}</h2>
        {data.perSubject.length === 0 && <p className="text-sm text-ink/55">{t('common.empty')}</p>}
        <div className="space-y-4">
          {data.perSubject.map((s) => (
            <div key={s.subjectId}>
              <div className="mb-1 flex items-baseline justify-between gap-2"><span className="text-sm font-bold">{s.name}</span><span className={`font-serif text-lg font-bold ${pctTone(s.percent)}`}>{s.percent}%</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-brand-50"><div className={`h-full rounded-full ${pctBar(s.percent)}`} style={{ width: `${s.percent}%` }} /></div>
              {s.percent < 75 && <div className="mt-1 flex items-center gap-1 text-xs font-bold text-bad"><AlertTriangle className="h-3.5 w-3.5" />{t('my.warn')}</div>}
            </div>
          ))}
        </div>
      </section>

      <section className="card divide-y divide-brand-100">
        <h2 className="px-4 py-3 text-base font-bold">{t('my.history')}</h2>
        {data.history.map((h, i) => (
          <div key={i} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <div className="min-w-0"><div className="truncate text-sm font-bold">{h.subject} · {t(`type.${h.sessionType}`)}</div><div className="text-xs text-ink/55">{h.date} · {h.time}{h.distanceM != null ? ` · ${h.distanceM} m` : ''}</div></div>
            <StatusBadge status={h.status} />
          </div>
        ))}
      </section>
    </div>
  );
}

