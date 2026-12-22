import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { Spinner } from './components/ui';
import { useAuth } from './lib/auth';
import { Role } from './lib/types';
import History from './pages/History';
import Login from './pages/Login';
import CuratorGroups from './pages/CuratorGroups';
import Manage from './pages/Manage';
import MyAttendance from './pages/MyAttendance';
import Scan from './pages/Scan';
import SessionLive from './pages/SessionLive';
import SessionStart from './pages/SessionStart';
import Stats from './pages/Stats';

const HOME: Record<Role, string> = { ADMIN: '/stats', TEACHER: '/session', STUDENT: '/scan' };

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
  const r = user.role;
  const only = (roles: Role[], el: JSX.Element) => (roles.includes(r) ? el : <Navigate to={HOME[r]} replace />);
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/curator" element={only(['TEACHER'], <CuratorGroups />)} />
        <Route path="/session" element={only(['TEACHER', 'ADMIN'], <SessionStart />)} />
        <Route path="/session/:id" element={only(['TEACHER', 'ADMIN'], <SessionLive />)} />
        <Route path="/history" element={only(['TEACHER', 'ADMIN'], <History />)} />
        <Route path="/stats" element={only(['TEACHER', 'ADMIN'], <Stats />)} />
        <Route path="/manage" element={only(['ADMIN'], <Navigate to="/manage/users" replace />)} />
        <Route path="/manage/:entity" element={only(['ADMIN'], <Manage />)} />
        <Route path="/scan" element={only(['STUDENT'], <Scan />)} />
        <Route path="/my" element={only(['STUDENT'], <MyAttendance />)} />
        <Route path="*" element={<Navigate to={HOME[r]} replace />} />
      </Route>
    </Routes>
  );
}
