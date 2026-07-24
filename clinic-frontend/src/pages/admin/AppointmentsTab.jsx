import { useEffect, useState, useCallback } from 'react';
import { api, STATUS, ApiError } from '../../api/client.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import StatusPill from '../../components/StatusPill.jsx';
import { formatRange } from '../../utils/format.js';

const STATUS_NAMES = Object.keys(STATUS); // ['Pending','Confirmed','Cancelled']
const FILTERS = ['All', ...STATUS_NAMES];
const emptyForm = { patientId: '', doctorId: '', startTime: '', endTime: '' };

export default function AppointmentsTab({ onCount }) {
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');

  // Create-appointment form state.
  const [form, setForm] = useState(emptyForm);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createInfo, setCreateInfo] = useState('');

  const loadAppointments = useCallback(async () => {
    const data = await api.getAllAppointments(token);
    setAppointments(data);
    onCount?.(data.length);
  }, [token, onCount]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([api.getAllAppointments(token), api.getDoctors(token), api.getPatients(token)])
      .then(([appts, docs, pats]) => {
        if (!active) return;
        setAppointments(appts);
        setDoctors(docs);
        setPatients(pats);
        onCount?.(appts.length);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [token, onCount]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const create = async (e) => {
    e.preventDefault();
    setCreateError('');
    setCreateInfo('');

    if (form.endTime <= form.startTime) {
      setCreateError('End time must be after start time.');
      return;
    }

    setCreating(true);
    try {
      await api.createAppointment(
        {
          patientId: Number(form.patientId),
          doctorId: Number(form.doctorId),
          startTime: form.startTime,
          endTime: form.endTime,
        },
        token
      );
      setForm(emptyForm);
      setCreateInfo('Appointment created.');
      await loadAppointments();
    } catch (err) {
      // 409 = the doctor's slot overlaps an active appointment.
      if (err instanceof ApiError && err.status === 409) {
        setCreateError('That time slot is already taken for this doctor. Pick another time.');
      } else {
        setCreateError(err.message || 'Unable to create appointment.');
      }
    } finally {
      setCreating(false);
    }
  };

  const changeStatus = async (id, statusName) => {
    setError('');
    try {
      const updated = await api.updateAppointmentStatus(id, STATUS[statusName], token);
      // PUT response omits patientName, so keep the loaded row and only swap status.
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: updated.status } : a)));
    } catch (err) {
      setError(err.message);
    }
  };

  const visible =
    filter === 'All' ? appointments : appointments.filter((a) => a.status === filter);

  const canCreate = patients.length > 0 && doctors.length > 0;

  return (
    <div className="fade-in">
      <div className="toolbar">
        <h2>Appointments</h2>
        <label className="filter">
          Status
          <select
            className="select-inline"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {FILTERS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Create appointment */}
      <form className="card inline-form" onSubmit={create}>
        <div className="field">
          <label htmlFor="a-patient">Patient</label>
          <select id="a-patient" name="patientId" value={form.patientId} onChange={update} required>
            <option value="" disabled>
              Select a patient…
            </option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName}
                {p.phoneNumber ? ` · ${p.phoneNumber}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="a-doctor">Doctor</label>
          <select id="a-doctor" name="doctorId" value={form.doctorId} onChange={update} required>
            <option value="" disabled>
              Select a doctor…
            </option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.fullName} — {d.specialty}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="a-start">Start</label>
          <input
            id="a-start"
            name="startTime"
            type="datetime-local"
            value={form.startTime}
            onChange={update}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="a-end">End</label>
          <input
            id="a-end"
            name="endTime"
            type="datetime-local"
            value={form.endTime}
            onChange={update}
            required
          />
        </div>

        <button className="btn btn-primary" disabled={creating || !canCreate}>
          {creating ? 'Creating…' : 'Create appointment'}
        </button>
      </form>

      {createError && <div className="alert alert-error">{createError}</div>}
      {createInfo && <div className="alert alert-info">{createInfo}</div>}
      {!canCreate && !loading && (
        <p className="muted" style={{ fontSize: '0.85rem', marginTop: '-0.4rem' }}>
          Add at least one patient and one doctor before creating appointments.
        </p>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : visible.length === 0 ? (
        <div className="card empty">
          {appointments.length === 0
            ? 'No appointments yet.'
            : `No ${filter.toLowerCase()} appointments.`}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Time</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Change status</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((a) => (
                <tr key={a.id}>
                  <td>{a.patientName || `#${a.patientId}`}</td>
                  <td>{a.doctorName || `#${a.doctorId}`}</td>
                  <td className="cell-time">{formatRange(a.startTime, a.endTime)}</td>
                  <td>
                    <StatusPill status={a.status} />
                  </td>
                  <td>
                    <div className="row-actions">
                      <select
                        className="select-inline"
                        value={a.status}
                        onChange={(e) => changeStatus(a.id, e.target.value)}
                      >
                        {STATUS_NAMES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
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
