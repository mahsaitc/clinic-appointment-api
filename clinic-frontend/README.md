# Clinic Frontend

React + Vite single-page app for the Clinic Appointment system. It consumes the
`ClinicAppointmentAPI` backend and handles patient login, doctor browsing, and
appointment booking/cancellation.

Part of the [Clinic Appointment mono-repo](../README.md).

## Prerequisites

- Node.js 18+ and npm
- The backend running and reachable (default `http://localhost:5200`). See the
  [root README](../README.md#backend-setup) for backend setup.

## Setup

```bash
cd clinic-frontend

# 1. Install dependencies
npm install

# 2. Configure the API base URL (a default .env is already included)
#    Edit .env if your backend runs elsewhere.
#    VITE_API_URL=http://localhost:5200

# 3. Start the dev server
npm run dev
```

The app runs at `http://localhost:5173`. The backend's CORS policy already allows
this origin.

To create a production build:

```bash
npm run build     # outputs to dist/
npm run preview   # serve the build locally
```

## How it connects to the backend

- The API base URL comes from the `VITE_API_URL` environment variable
  (see `.env` / `.env.example`), read in [`src/api/client.js`](src/api/client.js).
- On login/register the API returns a JWT. It is held in an auth context
  ([`src/auth/AuthContext.jsx`](src/auth/AuthContext.jsx)) and mirrored to
  `sessionStorage` so a refresh keeps you signed in for the tab's lifetime.
- Every protected request sends the token as an `Authorization: Bearer <token>`
  header. Routes under `/appointments` and `/doctors` are guarded by
  [`ProtectedRoute`](src/components/ProtectedRoute.jsx) and redirect to `/login`
  when unauthenticated.

## Pages

| Route | Purpose |
| --- | --- |
| `/login` | Sign in (POST `/api/auth/login`). |
| `/register` | Create a patient account (POST `/api/auth/register`). |
| `/doctors` | Browse doctors (GET `/api/doctors`). |
| `/appointments` | List your appointments, book a new one, and cancel existing ones. |
| `/admin` | Admin panel (Admin role only). See below. |

### Booking behaviour

- The booking form posts to `/api/appointments`. If the API returns **409
  Conflict** (the doctor's time slot overlaps an active appointment), the form
  shows a clear "time slot is already taken" message.
- Cancelling sends `PUT /api/appointments/{id}` with the `Cancelled` status.

## Admin panel

The `/admin` route is available only to users with the **Admin** role. The nav
link is hidden for non-admins, and the route guard
([`AdminRoute`](src/components/AdminRoute.jsx)) shows an "access denied" message
if a non-admin reaches it directly. It is a single page with three tabs (no
per-tab routing); each tab shows a loading state while fetching and a clear empty
state when there are no rows.

| Tab | What it does | Endpoints used |
| --- | --- | --- |
| **Doctors** | List doctors, add a doctor, edit inline, delete (with confirm). | `GET/POST/PUT/DELETE /api/doctors` |
| **Users** | List users with their linked patient, change role inline, delete (with confirm). A 409 (user has appointments) is shown as a clear message. | `GET /api/users`, `PUT /api/users/{id}/role`, `DELETE /api/users/{id}` |
| **Appointments** | List every appointment (patient, doctor, time, status), filter by status, change status inline. | `GET /api/appointments/all`, `PUT /api/appointments/{id}` |

To try it, sign in as an Admin. Create one via the API (see
[Seeding test data locally](../README.md#seeding-test-data-locally)) with
`"role": 2`, or promote an existing user from the Users tab.

## Test accounts

The backend ships with an empty database, so there are no default accounts.
Create one from the **Register** page (registers a patient), or seed an
admin/doctor/patient set with the API — see
[Seeding test data locally](../README.md#seeding-test-data-locally) in the root
README. Use throwaway credentials for local testing.

## Tech

- React (Vite)
- React Router
- Plain CSS (no UI framework), IBM Plex Sans / Mono via Google Fonts
- `fetch`-based API client (no HTTP library)
