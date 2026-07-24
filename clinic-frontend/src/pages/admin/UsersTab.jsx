import { useEffect, useState, useCallback } from 'react';
import { api, ROLE } from '../../api/client.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';

const ROLE_NAMES = Object.keys(ROLE); // ['Patient','Doctor','Admin']

export default function UsersTab({ onCount }) {
  const { token } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getUsers(token);
      setUsers(data);
      onCount?.(data.length);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, onCount]);

  useEffect(() => {
    load();
  }, [load]);

  const changeRole = async (id, roleName) => {
    setError('');
    try {
      const updated = await api.updateUserRole(id, ROLE[roleName], token);
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
    } catch (err) {
      setError(err.message);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await api.deleteUser(toDelete.id, token);
      setToDelete(null);
      await load();
    } catch (err) {
      // 409 = user has linked appointments; show the API's message clearly.
      setError(err.message);
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fade-in">
      <div className="toolbar">
        <h2>Users</h2>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : users.length === 0 ? (
        <div className="card empty">No users found.</div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Username</th>
                <th>Role</th>
                <th>Linked patient</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.username}</td>
                  <td>
                    <select
                      className="select-inline"
                      value={u.role}
                      onChange={(e) => changeRole(u.id, e.target.value)}
                    >
                      {ROLE_NAMES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="muted">{u.patientName || '—'}</td>
                  <td>
                    <div className="row-actions">
                      <button className="btn btn-danger btn-sm" onClick={() => setToDelete(u)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete user"
        message={toDelete ? `Delete user "${toDelete.username}"? This cannot be undone.` : ''}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
