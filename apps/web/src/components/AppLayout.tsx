import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/auth-context';

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="app-brand">Afric&apos;Éduc Access</span>
        <nav className="app-nav">
          <NavLink to="/" end>
            Mon badge
          </NavLink>
          <NavLink to="/history">Mon historique</NavLink>
          {user?.role === 'ADMIN' && (
            <>
              <NavLink to="/admin/users">Utilisateurs</NavLink>
              <NavLink to="/admin/scan">Scanner</NavLink>
              <NavLink to="/admin/history">Historique global</NavLink>
            </>
          )}
        </nav>
        <div className="app-user">
          <span>{user?.fullName}</span>
          <button type="button" onClick={handleLogout}>
            Déconnexion
          </button>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
