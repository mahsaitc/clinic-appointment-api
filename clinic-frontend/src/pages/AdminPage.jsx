import { useState, useCallback } from 'react';
import DoctorsTab from './admin/DoctorsTab.jsx';
import UsersTab from './admin/UsersTab.jsx';
import AppointmentsTab from './admin/AppointmentsTab.jsx';

const TABS = [
  { key: 'doctors', label: 'Doctors' },
  { key: 'users', label: 'Users' },
  { key: 'appointments', label: 'Appointments' },
];

export default function AdminPage() {
  const [active, setActive] = useState('doctors');
  const [counts, setCounts] = useState({});

  // Stable per-tab count setters so child effects don't re-run on every render.
  const setCount = useCallback(
    (key) => (n) => setCounts((prev) => (prev[key] === n ? prev : { ...prev, [key]: n })),
    []
  );

  return (
    <div className="page fade-in">
      <div className="page-head">
        <div className="eyebrow">Administration</div>
        <h1>Admin panel</h1>
        <p>Manage doctors, user roles, and every appointment in the clinic.</p>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={active === t.key}
            className={`tab ${active === t.key ? 'active' : ''}`}
            onClick={() => setActive(t.key)}
          >
            {t.label}
            {counts[t.key] != null && <span className="tab-count">{counts[t.key]}</span>}
          </button>
        ))}
      </div>

      {active === 'doctors' && <DoctorsTab onCount={setCount('doctors')} />}
      {active === 'users' && <UsersTab onCount={setCount('users')} />}
      {active === 'appointments' && <AppointmentsTab onCount={setCount('appointments')} />}
    </div>
  );
}
