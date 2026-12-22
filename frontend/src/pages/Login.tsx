import { FormEvent, useEffect, useState } from 'react';
import { GraduationCap, LogIn, Settings, UserPlus, X } from 'lucide-react';
import { Brand, LangSwitch } from '../components/Layout';
import { ErrorNote, Field } from '../components/ui';
import { useI18n } from '../i18n';
import { useAuth } from '../lib/auth';
import { api, getApiBase, setApiBase } from '../lib/api';
import { Group } from '../lib/types';

type Mode = 'login' | 'register';

export default function Login() {
  const { t } = useI18n();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [groupId, setGroupId] = useState('');
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupsError, setGroupsError] = useState<unknown>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [serverUrl, setServerUrl] = useState(getApiBase());

  useEffect(() => {
    if (mode !== 'register') return;
    api<Group[]>('/auth/groups').then((items) => { setGroups(items); setGroupsError(null); }).catch(setGroupsError);
  }, [mode]);

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setBusy(true); setError(null);
    try {
      if (mode === 'login') await login(email.trim(), password);
      else await register({ firstName, lastName, phone, email, password, groupId: groupId || null });
    } catch (err) { setError(err); setBusy(false); }
  };

  const saveServer = () => { setApiBase(serverUrl); setServerUrl(getApiBase()); setSettingsOpen(false); };
  const resetServer = () => { setApiBase(''); setServerUrl(getApiBase()); };

  return (
    <div className="safe-top safe-bottom min-h-full bg-paper px-4 py-5 sm:px-8 sm:py-8">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <Brand />
        <div className="flex items-center gap-2">
          <LangSwitch />
          <button type="button" className="glass-icon" aria-label={t('settings.title')} title={t('settings.title')} onClick={() => { setServerUrl(getApiBase()); setSettingsOpen(true); }}><Settings className="h-5 w-5" /></button>
        </div>
      </header>

      <main className="mx-auto grid min-h-[78vh] w-full max-w-6xl place-items-center py-8">
        <section className="glass-panel w-full max-w-lg p-6 sm:p-9">
          <div className="mb-6 flex items-start gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-glow"><GraduationCap className="h-6 w-6" /></div>
            <div><h1 className="font-serif text-2xl font-bold sm:text-3xl">{t('app.name')}</h1><p className="mt-1 text-sm text-ink/60">{t('app.univ')}</p></div>
          </div>
          <div className="mb-6 grid grid-cols-2 rounded-2xl bg-ink/5 p-1" role="tablist">
            <button type="button" role="tab" aria-selected={mode === 'login'} className={`min-h-11 rounded-xl px-3 text-sm font-bold transition ${mode === 'login' ? 'bg-white text-ink shadow-sm' : 'text-ink/55'}`} onClick={() => { setMode('login'); setError(null); }}>{t('login.loginTab')}</button>
            <button type="button" role="tab" aria-selected={mode === 'register'} className={`min-h-11 rounded-xl px-3 text-sm font-bold transition ${mode === 'register' ? 'bg-white text-ink shadow-sm' : 'text-ink/55'}`} onClick={() => { setMode('register'); setError(null); }}>{t('login.register')}</button>
          </div>
          <h2 className="mb-1 font-serif text-xl font-bold">{mode === 'login' ? t('login.title') : t('login.register')}</h2>
          {mode === 'register' && <p className="mb-5 text-sm text-ink/55">{t('login.registerHint')}</p>}
          <form onSubmit={(ev) => void submit(ev)} className="space-y-4">
            {mode === 'register' && <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t('f.firstName')}><input className="input" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required maxLength={80} /></Field>
                <Field label={t('f.lastName')}><input className="input" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} required maxLength={80} /></Field>
              </div>
              <Field label={t('f.group')}>
                <select className="input" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                  <option value="">{t('f.noGroup')}</option>
                  {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </Field>
              {groupsError && <ErrorNote error={groupsError} />}
              <Field label={t('f.phone')}><input className="input" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required minLength={5} maxLength={32} /></Field>
            </>}
            <Field label={t('login.email')}><input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} /></Field>
            <Field label={t('login.password')}><input className="input" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === 'register' ? 8 : 1} maxLength={128} /></Field>
            <ErrorNote error={error} />
            <button className="btn-primary w-full" disabled={busy || (mode === 'register' && !!groupsError)}>
              {mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {mode === 'login' ? t('login.submit') : t('login.register')}
            </button>
          </form>
        </section>
      </main>

      {settingsOpen && <div className="glass-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setSettingsOpen(false); }}>
        <section className="glass-panel w-full max-w-md p-6" role="dialog" aria-modal="true" aria-labelledby="server-settings-title">
          <div className="mb-5 flex items-center justify-between"><h2 id="server-settings-title" className="font-serif text-xl font-bold">{t('settings.title')}</h2><button className="glass-icon" aria-label={t('common.cancel')} onClick={() => setSettingsOpen(false)}><X className="h-5 w-5" /></button></div>
          <Field label={t('settings.url')}><input className="input" type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" value={serverUrl} onChange={(e) => setServerUrl(e.target.value)} placeholder="http://10.56.22.67:4000/api" /></Field>
          <p className="mt-2 text-xs text-ink/55">Enter the server address including port 4000. The setting is saved on this device.</p>
          <div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-ghost" onClick={resetServer}>{t('settings.reset')}</button><button className="btn-primary" onClick={saveServer}>{t('settings.save')}</button></div>
        </section>
      </div>}
    </div>
  );
}
