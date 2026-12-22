import { Crosshair, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Navigate, NavLink, useParams } from 'react-router-dom';
import { ErrorNote, Field, PageHeader, Spinner, useLoad } from '../components/ui';
import { TFn, TKey, useI18n } from '../i18n';
import { api } from '../lib/api';
import { getPosition } from '../lib/geo';
import { Lookup, User } from '../lib/types';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;
type Opt = { value: string | number; label: string };
interface FieldDef {
  key: string; label: TKey; type: 'text' | 'email' | 'password' | 'number' | 'select' | 'time'; step?: string;
  options?: (lk: Lookup, t: TFn) => Opt[]; render?: (row: Row, lk: Lookup, t: TFn) => string;
  table?: boolean; visible?: (form: Row) => boolean; nullable?: boolean; geo?: boolean;
}
interface EntityDef { title: TKey; fields: FieldDef[] }

const roomLabel = (lk: Lookup, r: { name: string; buildingId: string }) => `${lk.buildings.find((b) => b.id === r.buildingId)?.name ?? ''} / ${r.name}`;
const nameOf = (arr: Array<{ id: string; name: string }>, id: string) => arr.find((x) => x.id === id)?.name ?? '';

const ENTITIES: Record<string, EntityDef> = {
  users: {
    title: 'manage.users',
    fields: [
      { key: 'fullName', label: 'f.fullName', type: 'text' },
      { key: 'email', label: 'f.email', type: 'email' },
      { key: 'phone', label: 'f.phone', type: 'text' },
      { key: 'role', label: 'f.role', type: 'select', options: (_l, t) => (['ADMIN', 'TEACHER', 'STUDENT'] as const).map((r) => ({ value: r, label: t(`role.${r}`) })), render: (r, _l, t) => t(`role.${r.role as 'ADMIN'}`) },
      { key: 'groupId', label: 'f.group', type: 'select', nullable: true, visible: (f) => f.role === 'STUDENT', options: (lk) => lk.groups.map((g) => ({ value: g.id, label: g.name })), render: (r, lk) => nameOf(lk.groups, r.groupId) },
      { key: 'password', label: 'f.password', type: 'password', table: false },
    ],
  },
  groups: { title: 'manage.groups', fields: [
    { key: 'name', label: 'f.name', type: 'text' },
    { key: 'curatorId', label: 'f.curator', type: 'select', nullable: true, options: (lk) => lk.teachers.map((x) => ({ value: x.id, label: x.fullName })), render: (r, lk) => lk.teachers.find((x) => x.id === r.curatorId)?.fullName ?? '—' },
  ] },
  subjects: { title: 'manage.subjects', fields: [{ key: 'name', label: 'f.name', type: 'text' }] },
  buildings: {
    title: 'manage.buildings',
    fields: [
      { key: 'name', label: 'f.name', type: 'text' },
      { key: 'latitude', label: 'f.lat', type: 'number', step: '0.000001', geo: true },
      { key: 'longitude', label: 'f.lng', type: 'number', step: '0.000001' },
      { key: 'radiusM', label: 'f.radius', type: 'number', step: '1' },
    ],
  },
  rooms: {
    title: 'manage.rooms',
    fields: [
      { key: 'name', label: 'f.name', type: 'text' },
      { key: 'buildingId', label: 'f.building', type: 'select', options: (lk) => lk.buildings.map((b) => ({ value: b.id, label: b.name })), render: (r, lk) => nameOf(lk.buildings, r.buildingId) },
    ],
  },
  lessons: {
    title: 'manage.lessons',
    fields: [
      { key: 'subjectId', label: 'f.subject', type: 'select', options: (lk) => lk.subjects.map((s) => ({ value: s.id, label: s.name })), render: (r, lk) => nameOf(lk.subjects, r.subjectId) },
      { key: 'groupId', label: 'f.group', type: 'select', options: (lk) => lk.groups.map((g) => ({ value: g.id, label: g.name })), render: (r, lk) => nameOf(lk.groups, r.groupId) },
      { key: 'teacherId', label: 'f.teacher', type: 'select', options: (lk) => lk.teachers.map((x) => ({ value: x.id, label: x.fullName })), render: (r, lk) => lk.teachers.find((x) => x.id === r.teacherId)?.fullName ?? '' },
      { key: 'roomId', label: 'f.room', type: 'select', options: (lk) => lk.rooms.map((r) => ({ value: r.id, label: roomLabel(lk, r) })), render: (r, lk) => { const room = lk.rooms.find((x) => x.id === r.roomId); return room ? roomLabel(lk, room) : ''; } },
      { key: 'weekday', label: 'f.weekday', type: 'select', options: (_l, t) => [1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: n, label: t(`wd.${n}` as 'wd.1') })), render: (r, _l, t) => t(`wd.${r.weekday}` as 'wd.1') },
      { key: 'startTime', label: 'f.start', type: 'time' },
      { key: 'endTime', label: 'f.end', type: 'time' },
    ],
  },
};

function CrudPage({ entity, def }: { entity: string; def: EntityDef }) {
  const { t } = useI18n();
  const list = useLoad(() => api<Row[]>(`/admin/${entity}`), [entity]);
  const lk = useLoad(() => api<Lookup>('/lookup'), [entity]);
  const [form, setForm] = useState<Row | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!list.data || !lk.data) return [];
    const cell = (r: Row, f: FieldDef) => (f.render ? f.render(r, lk.data!, t) : String(r[f.key] ?? ''));
    return q ? list.data.filter((r) => def.fields.some((f) => f.table !== false && cell(r, f).toLowerCase().includes(q))) : list.data;
  }, [list.data, lk.data, search, def, t]);

  if (list.loading || lk.loading || !lk.data) return <Spinner />;
  const lookup = lk.data;
  const cols = def.fields.filter((f) => f.table !== false);

  const open = (row?: Row) => {
    setError(null);
    setEditId(row?.id ?? null);
    const init: Row = {};
    for (const f of def.fields) init[f.key] = row ? (f.type === 'password' ? '' : row[f.key] ?? '') : f.type === 'select' ? '' : f.type === 'number' ? (f.key === 'radiusM' ? 80 : '') : '';
    if (!row && entity === 'users') init.role = 'STUDENT';
    setForm(init);
  };

  const save = async () => {
    if (!form) return;
    setBusy(true); setError(null);
    try {
      const body: Row = {};
      for (const f of def.fields) {
        if (f.visible && !f.visible(form)) { if (f.nullable) body[f.key] = null; continue; }
        const v = form[f.key];
        if (f.type === 'password') { if (v) body[f.key] = v; continue; }
        if (f.type === 'number' || (f.type === 'select' && typeof lookupNumeric(f, lookup, t, v) === 'number')) body[f.key] = Number(v);
        else body[f.key] = f.nullable && v === '' ? null : v;
      }
      if (editId) await api(`/admin/${entity}/${editId}`, { method: 'PUT', body });
      else await api(`/admin/${entity}`, { method: 'POST', body });
      setForm(null); setEditId(null); list.reload(); lk.reload();
    } catch (e) { setError(e); } finally { setBusy(false); }
  };

  const remove = async (row: Row) => {
    if (!window.confirm(t('common.confirmDelete'))) return;
    setError(null);
    try { await api(`/admin/${entity}/${row.id}`, { method: 'DELETE' }); list.reload(); lk.reload(); } catch (e) { setError(e); }
  };

  const useMyLocation = async () => {
    try { const p = await getPosition(); setForm((f) => ({ ...f, latitude: Number(p.latitude.toFixed(6)), longitude: Number(p.longitude.toFixed(6)) })); } catch (e) { setError(e); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input className="input max-w-xs" placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn-primary" onClick={() => open()}><Plus className="h-4 w-4" />{t('common.add')}</button>
      </div>
      <ErrorNote error={error ?? list.error} />

      {form && (
        <div className="card space-y-4 border-brand-300 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {def.fields.filter((f) => !f.visible || f.visible(form)).map((f) => (
              <Field key={f.key} label={`${t(f.label)}${f.type === 'password' && editId ? ` ${t('f.passwordKeep')}` : ''}`}>
                {f.type === 'select' ? (
                  <select className="input" value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>
                    <option value="" disabled={!f.nullable}>—</option>
                    {f.options!(lookup, t).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : (
                  <div className="flex gap-2">
                    <input className="input" type={f.type} step={f.step} value={form[f.key]} autoComplete={f.type === 'password' ? 'new-password' : 'off'}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
                    {f.geo && <button type="button" className="btn-ghost shrink-0" aria-label={t('f.useMyLocation')} title={t('f.useMyLocation')} onClick={() => void useMyLocation()}><Crosshair className="h-4 w-4" /></button>}
                  </div>
                )}
              </Field>
            ))}
          </div>
          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy} onClick={() => void save()}>{t('common.save')}</button>
            <button className="btn-ghost" onClick={() => { setForm(null); setEditId(null); }}>{t('common.cancel')}</button>
          </div>
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px]">
          <thead className="border-b border-brand-100 bg-brand-50/60"><tr>{cols.map((f) => <th key={f.key} className="th">{t(f.label)}</th>)}<th className="th" /></tr></thead>
          <tbody className="divide-y divide-brand-100">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-brand-50/40">
                {cols.map((f) => <td key={f.key} className="td">{f.render ? f.render(r, lookup, t) : String(r[f.key] ?? '')}</td>)}
                <td className="td whitespace-nowrap text-right">
                  <button className="mr-1 inline-grid h-10 w-10 place-items-center rounded-lg text-brand-700 hover:bg-brand-50" aria-label={t('common.edit')} onClick={() => open(r)}><Pencil className="h-4 w-4" /></button>
                  <button className="inline-grid h-10 w-10 place-items-center rounded-lg text-bad hover:bg-brand-50" aria-label={t('common.delete')} onClick={() => void remove(r)}><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="p-6 text-center text-sm text-ink/55">{t('common.empty')}</div>}
      </div>
    </div>
  );
}

function TeachersPage() {
  const { t } = useI18n();
  const list = useLoad(() => api<User[]>('/admin/teachers'), []);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const save = async () => {
    setBusy(true); setError(null);
    try {
      await api('/admin/teachers', { method: 'POST', body: form });
      setForm({ fullName: '', email: '', phone: '', password: '' }); list.reload();
    } catch (e) { setError(e); } finally { setBusy(false); }
  };
  if (list.loading) return <Spinner />;
  return (
    <div className="space-y-4">
      <ErrorNote error={list.error} />
      <section className="card space-y-4 p-4">
        <h2 className="font-bold">{t('manage.teacherCreate')}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('f.fullName')}><input className="input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
          <Field label={t('f.email')}><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label={t('f.phone')}><input className="input" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label={t('f.password')}><input className="input" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
        </div>
        <ErrorNote error={error} />
        <button className="btn-primary" disabled={busy || form.fullName.trim().length < 2 || !form.email.includes('@') || form.phone.trim().length < 5 || form.password.length < 8} onClick={() => void save()}>{t('common.add')}</button>
      </section>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px]"><thead className="border-b border-brand-100 bg-brand-50/60"><tr>
          <th className="th">{t('f.fullName')}</th><th className="th">{t('f.email')}</th><th className="th">{t('f.phone')}</th>
        </tr></thead><tbody className="divide-y divide-brand-100">{list.data?.map((u) => <tr key={u.id}><td className="td font-bold">{u.fullName}</td><td className="td">{u.email}</td><td className="td">{u.phone ?? '—'}</td></tr>)}</tbody></table>
        {list.data?.length === 0 && <div className="p-6 text-center text-sm text-ink/55">{t('common.empty')}</div>}
      </div>
    </div>
  );
}

/** Числовые select-ы (день недели) отправляются числом, остальные — строкой. */
function lookupNumeric(f: FieldDef, lk: Lookup, t: TFn, _v: unknown): unknown {
  const first = f.options?.(lk, t)[0];
  return first?.value;
}

export default function Manage() {
  const { entity = '' } = useParams();
  const { t } = useI18n();
  const def = ENTITIES[entity];
  const teachers = entity === 'teachers';
  if (!def && !teachers) return <Navigate to="/manage/users" replace />;
  const tabs = [...Object.entries(ENTITIES).map(([key, d]) => [key, t(d.title)] as const), ['teachers', t('manage.teachers')] as const];
  return (
    <div>
      <PageHeader title={t('nav.manage')} />
      <div className="-mx-4 mb-5 flex gap-1 overflow-x-auto px-4 pb-1">
        {tabs.map(([key, label]) => (
          <NavLink key={key} to={`/manage/${key}`} className={({ isActive }) => `min-h-[40px] shrink-0 rounded-lg px-3 py-2 text-sm font-bold ${isActive ? 'bg-brand-900 text-white' : 'bg-white text-brand-700 ring-1 ring-brand-100 hover:bg-brand-50'}`}>{label}</NavLink>
        ))}
      </div>
      {teachers ? <TeachersPage /> : <CrudPage key={entity} entity={entity} def={def!} />}
    </div>
  );
}

