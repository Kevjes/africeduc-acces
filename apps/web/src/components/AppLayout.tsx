import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/auth-context';
import { useTheme } from '../lib/use-theme';
import { IconBadge, IconHistory, IconUsers, IconScan, IconLogout, IconMoon, IconSun } from './icons';
import { Brandmark } from './Brandmark';

function NavLinks({ role, onNavigate }: { role?: string; onNavigate?: () => void }) {
  return (
    <>
      <div className="sidebar-section">Espace personnel</div>
      <NavLink to="/" end className="sidebar-link" onClick={onNavigate}>
        <IconBadge />
        <span>Mon badge</span>
      </NavLink>
      <NavLink to="/history" className="sidebar-link" onClick={onNavigate}>
        <IconHistory />
        <span>Mon historique</span>
      </NavLink>

      {role === 'ADMIN' && (
        <>
          <div className="sidebar-section">Administration</div>
          <NavLink to="/admin/users" className="sidebar-link" onClick={onNavigate}>
            <IconUsers />
            <span>Utilisateurs</span>
          </NavLink>
          <NavLink to="/admin/scan" className="sidebar-link" onClick={onNavigate}>
            <IconScan />
            <span>Scanner</span>
          </NavLink>
          <NavLink to="/admin/history" className="sidebar-link" onClick={onNavigate}>
            <IconHistory />
            <span>Historique global</span>
          </NavLink>
        </>
      )}
    </>
  );
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const initials = (user?.fullName ?? '?')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="shell">
      <header className="topbar">
        <div className="sidebar-brand">
          <span className="sidebar-mark" aria-hidden="true">
            <Brandmark size={22} />
          </span>
          <div>
            <div className="sidebar-brand-name">Afric&apos;Éduc</div>
            <div className="sidebar-brand-sub">Access</div>
          </div>
        </div>
        <button
          type="button"
          className="topbar-menu-btn"
          onClick={() => setIsMenuOpen((v) => !v)}
          aria-label="Ouvrir le menu"
          aria-expanded={isMenuOpen}
        >
          <span />
          <span />
          <span />
        </button>
      </header>

      <aside className={`sidebar ${isMenuOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar-brand sidebar-brand--desktop">
          <span className="sidebar-mark" aria-hidden="true">
            <Brandmark size={22} />
          </span>
          <div>
            <div className="sidebar-brand-name">Afric&apos;Éduc</div>
            <div className="sidebar-brand-sub">Access</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <NavLinks role={user?.role} onNavigate={() => setIsMenuOpen(false)} />
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label="Changer de thème">
            {theme === 'light' ? <IconMoon /> : <IconSun />}
          </button>
          <div className="sidebar-user">
            <span className="avatar" aria-hidden="true">
              {initials}
            </span>
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">{user?.fullName}</div>
              <div className="sidebar-user-role">{user?.role === 'ADMIN' ? 'Administrateur' : 'Utilisateur'}</div>
            </div>
          </div>
          <button type="button" className="btn btn-ghost sidebar-logout" onClick={handleLogout}>
            <IconLogout /> <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {isMenuOpen && <div className="sidebar-scrim" onClick={() => setIsMenuOpen(false)} aria-hidden="true" />}

      <main className="shell-main">
        <div className="shell-main-inner rise-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
