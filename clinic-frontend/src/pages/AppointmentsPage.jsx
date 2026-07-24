import { useEffect, useState, useCallback } from 'react';
import { api, STATUS, ApiError } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';
import StatusPill from '../components/StatusPill.jsx';
import { formatRange } from '../utils/format.js';

const emptyForm = { doctorId: '', startTime: '', endTime: '' };

export default function AppointmentsPage() {
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadAppointments = useCallback(async () => {
    const data = await api.getAppointments(token);
    setAppointments(data);
  }, [token]);

  useEffect(() => {
    let active = true;
    Promise.all([api.getDoctors(token), api.getAppointments(token)])
      .then(([docs, appts]) => {
        if (!active) return;
        setDoctors(docs);
        setAppointments(appts);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [token]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const book = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (form.endTime <= form.startTime) {
      setError('End time must be after start time.');
      return;
    }

    setBusy(true);
    try {
      await api.createAppointment(
        {
          doctorId: Number(form.doctorId),
          startTime: form.startTime,
          endTime: form.endTime,
        },
        token
      );
      setForm(emptyForm);
      setInfo('Appointment booked.');
      await loadAppointments();
    } catch (err) {
      // 409 means the doctor's slot overlaps an existing active appointment.
      if (err instanceof ApiError && err.status === 409) {
        setError('That time slot is already taken for this doctor. Pick another time.');
      } else {
        setError(err.message || 'Unable to book appointment.');
      }
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (id) => {
    setError('');
    setInfo('');
    try {
      const updated = await api.updateAppointmentStatus(id, STATUS.Cancelled, token);
      setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
    } catch (err) {
      setError(err.message || 'Unable to cancel appointment.');
    }
  };

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div className="eyebrow">Your schedule</div>
        <h1>Appointments</h1>
        <p>Book a new visit and manage your upcoming appointments.</p>
      </div>

      <div className="split">
        {/* Booking form */}
        <div className="card card-pad booking">
          <h3 style={{ marginBottom: '1rem' }}>Book a visit</h3>
          {error && <div className="alert alert-error">{error}</div>}
          {info && <div className="alert alert-info">{info}</div>}

          <form onSubmit={book}>
            <div className="field">
              <label htmlFor="doctorId">Doctor</label>
              <select
                id="doctorId"
                name="doctorId"
                value={form.doctorId}
                onChange={update}
                required
              >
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
              <label htmlFor="startTime">Start</label>
              <input
                id="startTime"
                name="startTime"
                type="datetime-local"
                value={form.startTime}
                onChange={update}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="endTime">End</label>
              <input
                id="endTime"
                name="endTime"
                type="datetime-local"
                value={form.endTime}
                onChange={update}
                required
              />
            </div>

            <button className="btn btn-primary btn-block" disabled={busy || doctors.length === 0}>
              {busy ? 'Booking…' : 'Book appointment'}
            </button>
            {doctors.length === 0 && !loading && (
              <p className="muted" style={{ fontSize: '0.82rem', marginTop: '0.6rem' }}>
                No doctors available to book yet.
              </p>
            )}
          </form>
        </div>

        {/* Appointment list */}
        <div>
          {loading && <p className="muted">Loading…</p>}

          {!loading && appointments.length === 0 && (
            <div className="card empty">
              You have no appointments yet. Book your first visit on the left.
            </div>
          )}

          <div className="appt-list">
            {appointments.map((a) => (
              <div key={a.id} className={`card appt-row s-${a.status.toLowerCase()}`}>
                <div className="appt-main">
                  <div className="appt-doctor">{a.doctorName || `Doctor #${a.doctorId}`}</div>
                  <div className="appt-time">{formatRange(a.startTime, a.endTime)}</div>
                </div>
                <div className="appt-side">
                  <StatusPill status={a.status} />
                  {a.status !== 'Cancelled' && (
                    <button className="btn btn-danger" onClick={() => cancel(a.id)}>
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
