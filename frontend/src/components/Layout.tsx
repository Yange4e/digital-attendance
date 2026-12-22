import { BarChart3, ClipboardList, GraduationCap, History, LogOut, QrCode, ScanLine, Settings2, UserCheck, Users } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { Lang, TKey, useI18n } from '../i18n';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { Role } from '../lib/types';
import { useLoad } from './ui';

type Item = { to: string; label: TKey; icon: typeof QrCode };
const NAV: Record<Role, Item[]> = {
  ADMIN: [
    { to: '/stats', label: 'nav.stats', icon: BarChart3 },
    { to: '/manage', label: 'nav.manage', icon: Settings2 },
    { to: '/history', label: 'nav.history', icon: History },
  ],
  TEACHER: [
    { to: '/session', label: 'nav.session', icon: QrCode },
    { to: '/history', label: 'nav.history', icon: History },
    { to: '/stats', label: 'nav.stats', icon: BarChart3 },
  ],
  STUDENT: [
    { to: '/scan', label: 'nav.scan', icon: ScanLine },
    { to: '/my', label: 'nav.my', icon: ClipboardList },
  ],
};
const LANGS: Array<[Lang, string]> = [['kk', 'ҚАЗ'], ['ru', 'РУС'], ['en', 'ENG']];

export function LangSwitch() {
  const { lang, setLang } = useI18n();
  return <div className="inline-flex rounded-full bg-ink/5 p-1" role="group" aria-label="Language">
    {LANGS.map(([l, label]) => <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
      className={`min-h-8 rounded-full px-2.5 text-[11px] font-bold transition ${lang === l ? 'bg-white text-ink shadow-sm' : 'text-ink/55 hover:text-ink'}`}>{label}</button>)}
  </div>;
}

export function Brand({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  return <div className="flex items-center gap-2.5">
    <div className="grid h-10 w-10 place-items-center rounded-2xl bg-brand text-white shadow-glow"><GraduationCap className="h-5 w-5" /></div>
    <div className="leading-tight"><div className="whitespace-nowrap font-serif text-sm font-bold text-ink sm:text-base">{t('app.name')}</div>
      {!compact && <div className="max-w-[200px] text-[10px] text-ink/55">{t('app.univ')}</div>}</div>
  </div>;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const curated = useLoad(() => user?.role === 'TEACHER' ? api<Array<{ id: string }>>('/groups/curated') : Promise.resolve([]), [user?.id, user?.role]);
  if (!user) return null;
  const items = [...NAV[user.role]];
  if (user.role === 'TEACHER' && (curated.data?.length ?? 0) > 0) items.push({ to: '/curator', label: 'nav.curator', icon: Users });
  const link = (it: Item, mobile: boolean) => <NavLink key={it.to} to={it.to}
    className={({ isActive }) => mobile
      ? `flex min-h-[52px] flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[10px] font-bold transition ${isActive ? 'bg-brand text-white shadow-glow' : 'text-ink/55 hover:bg-white/70'}`
      : `flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition ${isActive ? 'bg-brand text-white shadow-glow' : 'text-ink/65 hover:bg-white/75 hover:text-ink'}`}>
      <it.icon className={mobile ? 'h-5 w-5' : 'h-4 w-4'} /><span>{t(it.label)}</span>
    </NavLink>;
  return <div className="min-h-full bg-paper">
    <header className="glass-nav sticky top-0 z-30 safe-top">
      <div className="mx-auto flex min-h-[68px] max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
        <Brand compact />
        <nav className="hidden items-center gap-1 md:flex">{items.map((i) => link(i, false))}</nav>
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 lg:flex"><UserCheck className="h-4 w-4 text-brand" /><span className="max-w-36 truncate text-xs font-semibold text-ink/70">{user.fullName}</span></div>
          <LangSwitch />
          <button onClick={logout} aria-label={t('nav.logout')} title={t('nav.logout')} className="glass-icon"><LogOut className="h-4 w-4" /></button>
        </div>
      </div>
      {user.groupName && <div className="mx-auto -mt-2 hidden max-w-7xl px-6 pb-2 text-[10px] text-ink/45 lg:block">{user.groupName}</div>}
    </header>
    <main className="mx-auto w-full max-w-7xl px-4 py-5 pb-28 sm:px-6 md:py-8 md:pb-10"><Outlet /></main>
    <nav className="glass-nav safe-bottom fixed inset-x-3 bottom-2 z-30 flex gap-1 rounded-[26px] p-2 shadow-glass md:hidden">{items.map((i) => link(i, true))}</nav>
  </div>;
}
