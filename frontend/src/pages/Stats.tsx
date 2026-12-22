import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ExportButtons from '../components/ExportButtons';
import { ErrorNote, Field, PageHeader, pctTone, Spinner, Stat, useLoad } from '../components/ui';
import { useI18n } from '../i18n';
import { api, qs } from '../lib/api';
import { Lookup, Overview, Row } from '../lib/types';

const COLORS = { PRESENT: '#548CFF', LATE: 'rgba(84,140,255,.48)', ABSENT: '#050505' };
const barColor = (p: number) => `rgba(84,140,255,${p >= 90 ? 1 : p >= 75 ? .62 : .32})`;

export default function Stats() {
  const { t } = useI18n();
  const [groupId, setGroup] = useState('');
  const [subjectId, setSubject] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [mode, setMode] = useState<'byDay' | 'byWeek'>('byDay');
  const filters = useMemo(() => ({ groupId, subjectId, from, to }), [groupId, subjectId, from, to]);

  const lk = useLoad(() => api<Lookup>('/lookup'), []);
  const ov = useLoad(() => api<Overview>(`/stats/overview${qs(filters)}`), [groupId, subjectId, from, to]);
  const d = ov.data;

  const pie = d ? [
    { key: 'PRESENT' as const, value: d.totals.present }, { key: 'LATE' as const, value: d.totals.late }, { key: 'ABSENT' as const, value: d.totals.absent },
  ].filter((x) => x.value > 0) : [];

  const lines = [
    [lk.data?.groups.find((g) => g.id === groupId)?.name, lk.data?.subjects.find((s) => s.id === subjectId)?.name].filter(Boolean).join(' · '),
    from || to ? `${from || '…'} — ${to || '…'}` : '',
  ].filter(Boolean) as string[];

  return (
    <div>
      <PageHeader title={t('st.title')} />
      <div className="card mb-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label={t('col.group')}><select className="input" value={groupId} onChange={(e) => setGroup(e.target.value)}><option value="">{t('common.all')}</option>{lk.data?.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
        <Field label={t('col.subject')}><select className="input" value={subjectId} onChange={(e) => setSubject(e.target.value)}><option value="">{t('common.all')}</option>{lk.data?.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        <Field label={t('st.from')}><input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label={t('st.to')}><input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
      </div>
      <ErrorNote error={ov.error} />
      {ov.loading && !d ? <Spinner /> : d && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label={t('st.overall')} value={`${d.totals.percent}%`} tone={pctTone(d.totals.percent)} />
            <Stat label={t('status.PRESENT')} value={d.totals.present} tone="text-ok" />
            <Stat label={t('status.LATE')} value={d.totals.late} tone="text-warn" />
            <Stat label={t('status.ABSENT')} value={d.totals.absent} tone="text-bad" />
          </div>

          <section className="card p-4">
            <h2 className="mb-3 text-base font-bold">{t('st.bySessionType')}</h2>
            {d.bySessionType.length === 0 ? <p className="text-sm text-ink/55">{t('common.empty')}</p> : (
              <div className="grid gap-3 sm:grid-cols-3">
                {d.bySessionType.map((x) => <Stat key={x.sessionType} label={t(`type.${x.sessionType}`)} value={`${x.percent}% · ${x.present + x.late}/${x.total}`} />)}
              </div>
            )}
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <section className="card p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold">{t('st.trend')}</h2>
                <div className="inline-flex rounded-lg bg-brand-50 p-0.5 text-xs font-bold">
                  {(['byDay', 'byWeek'] as const).map((m) => <button key={m} onClick={() => setMode(m)} className={`min-h-[34px] rounded-md px-3 ${mode === m ? 'bg-white text-brand-800 shadow-sm' : 'text-brand-700'}`}>{t(m === 'byDay' ? 'st.day' : 'st.week')}</button>)}
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer>
                  <LineChart data={d[mode]} margin={{ left: -16, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(5,5,5,.1)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v: string) => v.slice(5)} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: number) => `${v}%`} />
                    <ReferenceLine y={75} stroke="#050505" strokeDasharray="4 4" />
                    <Line type="monotone" dataKey="percent" stroke="#548CFF" strokeWidth={2.5} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="card p-4">
              <h2 className="mb-3 text-base font-bold">{t('st.pie')}</h2>
              <div className="h-64">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={pie} dataKey="value" nameKey="key" innerRadius={52} outerRadius={84} paddingAngle={2}>
                      {pie.map((p) => <Cell key={p.key} fill={COLORS[p.key]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number, _n, item) => [v, t(`status.${(item.payload as { key: 'PRESENT' }).key}`)]} />
                    <Legend formatter={(v: string) => t(`status.${v as 'PRESENT'}`)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="card p-4">
              <h2 className="mb-3 text-base font-bold">{t('st.groups')}</h2>
              <div style={{ height: Math.max(140, d.byGroup.length * 44 + 30) }}>
                <ResponsiveContainer>
                  <BarChart data={d.byGroup} layout="vertical" margin={{ left: 8, right: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(5,5,5,.1)" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v: number) => `${v}%`} />
                    <Bar dataKey="percent" radius={[0, 6, 6, 0]} label={{ position: 'right', fontSize: 11, formatter: (v: number) => `${v}%` }}>
                      {d.byGroup.map((g) => <Cell key={g.groupId} fill={barColor(g.percent)} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="card p-4">
              <h2 className="mb-3 text-base font-bold">{t('st.risk')}</h2>
              {d.risk.length === 0 ? <p className="py-8 text-center text-sm text-ink/55">{t('st.noRisk')}</p> : (
                <div className="max-h-72 divide-y divide-brand-100 overflow-y-auto">
                  {d.risk.map((r) => (
                    <div key={r.studentId} className="flex items-center justify-between gap-3 py-2">
                      <div className="min-w-0"><div className="truncate text-sm font-bold">{r.fullName}</div><div className="text-xs text-ink/55">{r.group} · {t('status.ABSENT')}: {r.absent}/{r.total}</div></div>
                      <span className="font-serif text-lg font-bold text-bad">{r.percent}%</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="card p-4">
            <h2 className="mb-3 text-base font-bold">{t('ex.export')}</h2>
            <ExportButtons getRows={() => api<Row[]>(`/reports/rows${qs(filters)}`)} meta={() => ({ title: t('ex.title'), lines, filename: `attendance_report_${new Date().toISOString().slice(0, 10)}` })} />
          </section>
        </div>
      )}
    </div>
  );
}
