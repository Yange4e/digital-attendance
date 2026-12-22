import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { ErrorNote, PageHeader, Spinner, useLoad } from '../components/ui';
import { useI18n } from '../i18n';
import { api } from '../lib/api';

interface StudentItem { id: string; firstName: string; lastName: string; fullName: string; email: string; phone: string | null }
interface CuratedGroup { id: string; name: string; students: StudentItem[]; candidates: StudentItem[] }

export default function CuratorGroups() {
  const { t } = useI18n();
  const groups = useLoad(() => api<CuratedGroup[]>('/groups/curated'), []);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  if (groups.loading) return <Spinner />;
  return <div className="space-y-5">
    <PageHeader title={t('curator.title')} />
    <ErrorNote error={error ?? groups.error} />
    {!groups.data?.length ? <div className="glass-panel p-6 text-center text-ink/55">{t('curator.empty')}</div> : groups.data.map((g) => (
      <section key={g.id} className="glass-panel space-y-4 p-5">
        <h2 className="font-serif text-xl font-bold">{t('curator.group')}: {g.name} <span className="text-sm font-normal text-ink/55">· {g.students.length}</span></h2>
        {g.students.length > 0 ? <div className="divide-y divide-ink/10">{g.students.map((s) => <div key={s.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm"><span className="font-semibold">{s.fullName}</span><span className="text-ink/55">{s.email}{s.phone ? ` · ${s.phone}` : ''}</span></div>)}</div> : <p className="text-sm text-ink/55">{t('common.empty')}</p>}
        {g.candidates.length > 0 && <div className="flex flex-col gap-2 sm:flex-row">
          <select className="input" aria-label={t('curator.student')} value={selected[g.id] ?? ''} onChange={(e) => setSelected({ ...selected, [g.id]: e.target.value })}>
            <option value="">{t('curator.student')}</option>{g.candidates.map((s) => <option key={s.id} value={s.id}>{s.fullName} · {s.email}</option>)}
          </select>
          <button className="btn-primary shrink-0" disabled={!selected[g.id] || busy === g.id} onClick={async () => {
            setBusy(g.id); setError(null);
            try { await api(`/groups/${g.id}/students`, { method: 'POST', body: { studentId: selected[g.id] } }); setSelected({ ...selected, [g.id]: '' }); groups.reload(); }
            catch (e) { setError(e); } finally { setBusy(null); }
          }}><UserPlus className="h-4 w-4" />{t('curator.addStudent')}</button>
        </div>}
      </section>
    ))}
  </div>;
}
