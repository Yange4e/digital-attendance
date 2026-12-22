import { Link } from 'react-router-dom';
import { ErrorNote, fmtDateTime, PageHeader, Spinner, useLoad } from '../components/ui';
import { useI18n } from '../i18n';
import { api } from '../lib/api';
import { SessionSummary } from '../lib/types';

export default function History() {
  const { t } = useI18n();
  const { data, error, loading } = useLoad(() => api<SessionSummary[]>('/sessions'), []);
  if (loading) return <Spinner />;
  return (
    <div>
      <PageHeader title={t('h.title')} />
      <ErrorNote error={error} />
      {data && data.length === 0 && <div className="card p-6 text-center text-ink/55">{t('common.empty')}</div>}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead className="border-b border-brand-100 bg-brand-50/60">
            <tr><th className="th">{t('col.date')}</th><th className="th">{t('col.subject')}</th><th className="th">{t('col.group')}</th><th className="th">{t('col.room')}</th>
              <th className="th">{t('col.sessionType')}</th><th className="th">{t('status.PRESENT')}</th><th className="th">{t('status.LATE')}</th><th className="th">{t('status.ABSENT')}</th><th className="th" /></tr>
          </thead>
          <tbody className="divide-y divide-brand-100">
            {data?.map((s) => (
              <tr key={s.id} className="hover:bg-brand-50/40">
                <td className="td whitespace-nowrap">{fmtDateTime(s.startedAt)}{s.status === 'ACTIVE' && <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-ok">{t('s.live')}</span>}</td>
                <td className="td font-bold">{s.subject}</td><td className="td">{s.group}</td><td className="td">{s.room}</td><td className="td">{t(`type.${s.sessionType}`)}</td>
                <td className="td text-ok">{s.present}</td><td className="td text-warn">{s.late}</td><td className="td text-bad">{s.absent}</td>
                <td className="td text-right"><Link className="font-bold text-brand-600 hover:underline" to={`/session/${s.id}`}>{t('common.open')} →</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

