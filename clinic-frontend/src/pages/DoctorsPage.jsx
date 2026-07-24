import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

export default function DoctorsPage() {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getDoctors(token)
      .then((data) => active && setDoctors(data))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div className="eyebrow">Care team</div>
        <h1>Doctors</h1>
        <p>Specialists available for appointments.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && doctors.length === 0 && !error && (
        <div className="card empty">No doctors have been added yet.</div>
      )}

      <div className="grid">
        {doctors.map((d) => (
          <div key={d.id} className="card doctor-card">
            <div className="doctor-avatar">{initials(d.fullName)}</div>
            <h3>{d.fullName}</h3>
            <div className="doctor-specialty">{d.specialty}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
