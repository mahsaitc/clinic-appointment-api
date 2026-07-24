# Clinic Appointment

A small full-stack clinic booking system, organized as a **mono-repo** with two independent parts:

| Part | Folder | Stack |
| --- | --- | --- |
| Backend REST API | [`ClinicAppointmentAPI/`](ClinicAppointmentAPI) | ASP.NET Core 8+ Web API, EF Core (SQLite), JWT auth |
| Frontend SPA | [`clinic-frontend/`](clinic-frontend) | React + Vite, React Router |

The two apps run **independently**, each with its own toolchain and package manager. The frontend talks to the backend over HTTP and authenticates with a JWT bearer token.

---

## Summary

Patients register and log in, browse doctors, and book appointments. The API prevents double-booking: a doctor cannot have two active (Pending/Confirmed) appointments whose time ranges overlap. Doctor records are managed by an Admin. Authentication is stateless via JWT.

---

## Tech stack

**Backend**
- ASP.NET Core Web API (.NET 8/9)
- Entity Framework Core with SQLite (`clinic.db`)
- JWT bearer authentication (`Microsoft.AspNetCore.Authentication.JwtBearer`)
- PBKDF2 password hashing (BCL, no external dependency)
- Swagger / Swashbuckle with a Bearer "Authorize" button

**Frontend**
- React (Vite)
- React Router
- Fetch-based API client with an auth context

---

## Backend setup

From the repository root:

```bash
cd ClinicAppointmentAPI

# 1. Restore NuGet packages
dotnet restore

# 2. Create/upgrade the SQLite database from migrations
dotnet ef database update

# 3. Run the API
dotnet run
```

The API listens on `http://localhost:5200` (and `https://localhost:7273` with the `https` profile).
Swagger UI: `http://localhost:5200/swagger`.

> `dotnet ef` requires the EF Core CLI tool. Install once with:
> `dotnet tool install --global dotnet-ef`

### Configuration

JWT and database settings live in `ClinicAppointmentAPI/appsettings.json`:

```json
{
  "ConnectionStrings": { "DefaultConnection": "Data Source=clinic.db" },
  "Jwt": {
    "Secret": "CHANGE_THIS_TO_A_LONG_RANDOM_SECRET_AT_LEAST_32_CHARS_1234567890",
    "Issuer": "ClinicAppointmentAPI",
    "Audience": "ClinicAppointmentClient",
    "ExpiresHours": "8"
  }
}
```

Replace `Jwt:Secret` with a long random value before any real deployment.

### Seeding test data locally

`clinic.db` is **not** committed — it is created empty by `dotnet ef database update`
and ignored by git. Create your own accounts and data after the API is running.

You can register a patient straight from the frontend's Register page, or seed a
full set (admin → doctor → patient) with the API. User roles are
`Patient` (0), `Doctor` (1), `Admin` (2). Example with the API on port 5200:

```bash
# 1. Create an Admin and capture its token
TOKEN=$(curl -s -X POST http://localhost:5200/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123","role":2}' \
  | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')

# 2. Create a doctor (Admin only)
curl -s -X POST http://localhost:5200/api/doctors \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"fullName":"Dr. House","specialty":"Diagnostics"}'

# 3. Register a patient (role defaults to Patient)
curl -s -X POST http://localhost:5200/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"patient","password":"patient123","fullName":"Jane Doe","phoneNumber":"0912"}'
```

> Use throwaway credentials for local testing only. Choose your own passwords —
> the values above are placeholders, not shipped accounts.

To reset, delete `clinic.db` and re-run `dotnet ef database update`.

---

## API endpoints

All endpoints are prefixed with `/api`. Endpoints marked 🔒 require an
`Authorization: Bearer <token>` header. Doctor **writes** additionally require the `Admin` role.

### Auth

| Method | Route | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create a user; a Patient-role user also gets a linked patient profile. Returns a JWT. |
| POST | `/api/auth/login` | Validate credentials, return a JWT. |

### Appointments 🔒

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/appointments` | List appointments (patients see their own; staff see all). |
| POST | `/api/appointments` | Book an appointment. **409** if the doctor's slot overlaps an active appointment. |
| PUT | `/api/appointments/{id}` | Update an appointment's status (e.g. to `Cancelled`). |
| DELETE | `/api/appointments/{id}` | Delete an appointment. |

### Doctors 🔒

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/doctors` | List doctors. |
| GET | `/api/doctors/{id}` | Get one doctor. |
| POST | `/api/doctors` | Create a doctor. **Admin only.** |
| PUT | `/api/doctors/{id}` | Update a doctor. **Admin only.** |
| DELETE | `/api/doctors/{id}` | Delete a doctor. **Admin only.** |

### Patients 🔒

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/patients` | List patients. |
| GET | `/api/patients/{id}` | Get one patient. |
| POST | `/api/patients` | Create a patient. |
| PUT | `/api/patients/{id}` | Update a patient. |
| DELETE | `/api/patients/{id}` | Delete a patient. |

---

## Sample request/response — `POST /api/appointments`

**Request**

```http
POST /api/appointments HTTP/1.1
Host: localhost:5200
Authorization: Bearer eyJhbGciOiInR5cCI6...
Content-Type: application/json

{
  "doctorId": 1,
  "startTime": "2026-08-01T10:00:00",
  "endTime": "2026-08-01T10:30:00"
}
```

**Response — `201 Created`**

```json
{
  "id": 1,
  "patientId": 1,
  "doctorId": 1,
  "doctorName": "Dr. House",
  "startTime": "2026-08-01T10:00:00",
  "endTime": "2026-08-01T10:30:00",
  "status": "Pending"
}
```

**Response — `409 Conflict`** (slot already taken for that doctor)

```json
{
  "message": "The selected time slot is already booked for this doctor."
}
```

> Note: a Patient-role caller books for themselves — `patientId` is taken from the
> token, not the request body. Staff (Admin/Doctor) must include `patientId` in the body.

---

## Frontend

The React app lives in [`clinic-frontend/`](clinic-frontend). See
[`clinic-frontend/README.md`](clinic-frontend/README.md) for install and run
instructions (`npm install`, `npm run dev`) and how it connects to this API
via the `VITE_API_URL` environment variable.
