const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5200';

// Thrown for any non-2xx response; carries the HTTP status so callers
// can special-case things like 409 (slot taken).
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const message = (data && data.message) || `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }
  return data;
}

// Enum values matching the backend (default JSON binder expects numbers).
export const STATUS = { Pending: 0, Confirmed: 1, Cancelled: 2 };
export const ROLE = { Patient: 0, Doctor: 1, Admin: 2 };

export const api = {
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),

  getDoctors: (token) => request('/api/doctors', { token }),
  getPatients: (token) => request('/api/patients', { token }),
  createDoctor: (payload, token) =>
    request('/api/doctors', { method: 'POST', body: payload, token }),
  updateDoctor: (id, payload, token) =>
    request(`/api/doctors/${id}`, { method: 'PUT', body: payload, token }),
  deleteDoctor: (id, token) => request(`/api/doctors/${id}`, { method: 'DELETE', token }),

  getAppointments: (token) => request('/api/appointments', { token }),
  getAllAppointments: (token) => request('/api/appointments/all', { token }),
  createAppointment: (payload, token) =>
    request('/api/appointments', { method: 'POST', body: payload, token }),
  updateAppointmentStatus: (id, status, token) =>
    request(`/api/appointments/${id}`, { method: 'PUT', body: { status }, token }),

  // Admin — users
  getUsers: (token) => request('/api/users', { token }),
  updateUserRole: (id, role, token) =>
    request(`/api/users/${id}/role`, { method: 'PUT', body: { role }, token }),
  deleteUser: (id, token) => request(`/api/users/${id}`, { method: 'DELETE', token }),
};
