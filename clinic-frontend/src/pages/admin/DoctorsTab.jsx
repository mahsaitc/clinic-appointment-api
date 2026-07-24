import { useEffect, useState, useCallback } from 'react';
import { api } from '../../api/client.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';

const emptyForm = { fullName: '', specialty: '' };

export default function DoctorsTab({ onCount }) {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addForm, setAddForm] = useState(emptyForm);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getDoctors(token);
      setDoctors(data);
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

  const add = async (e) => {
    e.preventDefault();
    setError('');
    setAdding(true);
    try {
      await api.createDoctor(addForm, token);
      setAddForm(emptyForm);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  };

  const startEdit = (d) => {
    setEditingId(d.id);
    setEditForm({ fullName: d.fullName, specialty: d.specialty });
  };

  const saveEdit = async (id) => {
    setError('');
    try {
      await api.updateDoctor(id, editForm, token);
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await api.deleteDoctor(toDelete.id, token);
      setToDelete(null);
      await load();
    } catch (err) {
      setError(err.message);
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fade-in">
      <div className="toolbar">
        <h2>Doctors</h2>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Add doctor */}
      <form className="card inline-form" onSubmit={add}>
        <div className="field">
          <label htmlFor="d-name">Full name</label>
          <input
            id="d-name"
            value={addForm.fullName}
            onChange={(e) => setAddForm({ ...addForm, fullName: e.target.value })}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="d-spec">Specialty</label>
          <input
            id="d-spec"
            value={addForm.specialty}
            onChange={(e) => setAddForm({ ...addForm, specialty: e.target.value })}
            required
          />
        </div>
        <button className="btn btn-primary" disabled={adding}>
          {adding ? 'Adding…' : 'Add doctor'}
        </button>
      </form>

      {loading ? (
        <p className="muted">Loading…</p>
      ) : doctors.length === 0 ? (
        <div className="card empty">No doctors yet. Add one above.</div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Name</th>
                <th>Specialty</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => (
                <tr key={d.id}>
                  {editingId === d.id ? (
                    <>
                      <td>
                        <input
                          className="select-inline"
                          value={editForm.fullName}
                          onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          className="select-inline"
                          value={editForm.specialty}
                          onChange={(e) => setEditForm({ ...editForm, specialty: e.target.value })}
                        />
                      </td>
                      <td>
                        <div className="row-actions">
                          <button className="btn btn-primary btn-sm" onClick={() => saveEdit(d.id)}>
                            Save
                          </button>
                          <button className="btn btn-ghost btn-sm" onClick={() => setEditingId(null)}>
                            Cancel
                          </button>
                        </div>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{d.fullName}</td>
                      <td className="muted">{d.specialty}</td>
                      <td>
                        <div className="row-actions">
                          <button className="btn btn-ghost btn-sm" onClick={() => startEdit(d)}>
                            Edit
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => setToDelete(d)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete doctor"
        message={
          toDelete ? `Delete ${toDelete.fullName}? This cannot be undone.` : ''
        }
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
