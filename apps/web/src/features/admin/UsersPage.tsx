import { useEffect, useState, type FormEvent } from 'react';
import { apiClient, extractErrorMessage } from '../../lib/api-client';
import type { UserRecord } from '../../lib/types';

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
    <section>
      <h1>Gestion des utilisateurs</h1>

      <form className="inline-form" onSubmit={handleCreate}>
        <h2>Créer un utilisateur</h2>
        <div className="form-row">
          <input
            type="text"
            placeholder="Nom complet"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <input
            type="email"
            placeholder="Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Mot de passe (min. 8 caractères)"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <select value={role} onChange={(e) => setRole(e.target.value as 'USER' | 'ADMIN')}>
            <option value="USER">USER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Création…' : 'Créer'}
          </button>
        </div>
        {formError && <p className="error-text">{formError}</p>}
      </form>

      {isLoading ? (
        <p>Chargement…</p>
      ) : error ? (
        <p className="error-text">{error}</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Email</th>
              <th>Rôle</th>
              <th>Statut</th>
              <th>Créé le</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.fullName}</td>
                <td>{user.email}</td>
                <td>{user.role}</td>
                <td>{user.isActive ? 'Actif' : 'Désactivé'}</td>
                <td>{new Date(user.createdAt).toLocaleDateString('fr-FR')}</td>
                <td>
                  <button type="button" onClick={() => toggleActive(user)}>
                    {user.isActive ? 'Désactiver' : 'Activer'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
