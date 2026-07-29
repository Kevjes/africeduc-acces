import { useEffect, useState, type FormEvent } from 'react';
import { apiClient, extractErrorMessage } from '../../lib/api-client';
import type { UserRecord } from '../../lib/types';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState } from '../../components/EmptyState';

function initialsOf(name: string) {
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function UsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'USER' | 'ADMIN'>('USER');

  function loadUsers() {
    setIsLoading(true);
    apiClient
      .get<UserRecord[]>('/users')
      .then((res) => setUsers(res.data))
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setIsLoading(false));
  }

  useEffect(loadUsers, []);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    setIsSubmitting(true);
    try {
      await apiClient.post('/users', { email, password, fullName, role });
      setEmail('');
      setPassword('');
      setFullName('');
      setRole('USER');
      loadUsers();
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Impossible de créer cet utilisateur'));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function toggleActive(user: UserRecord) {
    const action = user.isActive ? 'deactivate' : 'activate';
    try {
      await apiClient.patch(`/users/${user.id}/${action}`);
      loadUsers();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Utilisateurs"
        description="Créez des comptes et gérez leur accès à la plateforme."
      />

      <form className="form-card" onSubmit={handleCreate}>
        <h2 className="form-card-title">Créer un utilisateur</h2>
        <div className="form-row">
          <div className="field">
            <label htmlFor="fullName">Nom complet</label>
            <input
              id="fullName"
              className="input"
              type="text"
              placeholder="Aminata Diallo"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="newEmail">Email</label>
            <input
              id="newEmail"
              className="input"
              type="email"
              placeholder="aminata@africeduc.dev"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="newPassword">Mot de passe</label>
            <input
              id="newPassword"
              className="input"
              type="password"
              placeholder="Min. 8 caractères"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="field" style={{ maxWidth: 140 }}>
            <label htmlFor="role">Rôle</label>
            <select id="role" className="input" value={role} onChange={(e) => setRole(e.target.value as 'USER' | 'ADMIN')}>
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Création…' : 'Créer'}
          </button>
        </div>
        {formError && <p className="form-error">{formError}</p>}
      </form>

      {isLoading ? (
        <p className="loading-text">Chargement…</p>
      ) : error ? (
        <EmptyState tone="danger" title="Utilisateurs indisponibles" description={error} />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Utilisateur</th>
                <th>Rôle</th>
                <th>Statut</th>
                <th>Créé le</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="user-name-cell">
                      <span className="avatar" aria-hidden="true">
                        {initialsOf(user.fullName)}
                      </span>
                      <div>
                        <div style={{ fontWeight: 600 }}>{user.fullName}</div>
                        <div style={{ color: 'var(--ink-muted)', fontSize: 'var(--text-xs)' }}>{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="chip chip-neutral">{user.role}</span>
                  </td>
                  <td>
                    <span className={`chip ${user.isActive ? 'chip-success' : 'chip-danger'}`}>
                      {user.isActive ? 'Actif' : 'Désactivé'}
                    </span>
                  </td>
                  <td className="mono">{new Date(user.createdAt).toLocaleDateString('fr-FR')}</td>
                  <td>
                    <button
                      type="button"
                      className={user.isActive ? 'btn btn-danger-ghost' : 'btn btn-ghost'}
                      onClick={() => toggleActive(user)}
                    >
                      {user.isActive ? 'Désactiver' : 'Activer'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
