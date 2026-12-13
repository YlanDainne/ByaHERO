# ByaHERO — University Campus Peer-to-Peer Carpooling & Commuter Coordination

A university campus peer-to-peer carpooling and commuter coordination system built with **React + Tailwind CSS + Leaflet** and **Java Spring Boot 3 + PostgreSQL (Supabase)**.

## Implemented Features (Increments 1, 2 & 3)
1. **User Account Creation & Institutional Onboarding (`/register`, `POST /api/auth/register`)**:
   - Validates required fields, highlights `@cit.edu`, prevents duplicate accounts (`409 Conflict`), hashes passwords with **BCrypt** (strength 12), and encrypts `DRIVER` license and OR/CR values at rest with **AES-256-GCM**.
2. **Authentication & Session Management (`/login`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`)**:
   - Issues signed **JWT** tokens stored in **`HttpOnly; SameSite=Strict`** cookies (`byahero_auth`).
3. **Role-Based Dashboards & Driver Verification Audit**:
   - Separate dashboards for **Passenger** (`/passenger/dashboard`), **Driver** (`/driver/dashboard`), and **Campus Safety Admin** (`/admin/dashboard`).
   - Admins audit and approve/reject drivers (`PATCH /api/admin/drivers/{id}/verification`); unverified drivers are blocked from publishing rides (`403 Forbidden`).
4. **Profile Management & Password Recovery**:
   - Edit own profile (`GET/PUT /api/profile`, ownership-enforced `403` on other users), change password (`POST /api/auth/change-password`), and forgot/reset password with single-use, 15-minute expiring SHA-256 tokens.
5. **Route Creation & Waypoint Scheduling (`/api/rides`, `POST /api/rides`, `GET /api/rides/my`)**:
   - Verified drivers place origin, pickup waypoints, and CIT-U gate destinations on an interactive **Leaflet + OpenStreetMap + OSRM** map, auto-computing road polylines and travel duration, seat capacity (1–8), and travel guidelines.
6. **Interactive Route Discovery & Atomic Seat Reservations (`GET /api/rides`, `POST /api/bookings`, `PATCH /api/bookings/{id}/respond`, `POST /api/bookings/{id}/cancel`)**:
   - Passengers filter rides by keyword, CIT-U gate, vehicle type, seat availability, and departure window; inspect driver verification and trip history; and reserve seats at a chosen waypoint using PostgreSQL **`SELECT ... FOR UPDATE`** (`PESSIMISTIC_WRITE`) row locking.
7. **Trip Lifecycle, 4-Digit Boarding Codes & SMS Alerts (`PATCH /api/rides/{id}/status`, `POST /api/rides/{id}/bookings/{bookingId}/verify-boarding`, `GET /api/bookings/sms`)**:
   - Drivers advance trips (`SCHEDULED → DEPARTING_SOON → EN_ROUTE → ARRIVED → COMPLETED`), triggering automated SMS alerts (Semaphore gateway when `SEMAPHORE_API_KEY` is set, or demo inbox logs), and verify passenger 4-digit boarding codes before departure.

## Setup & Running

### 1. Configure Supabase PostgreSQL
Copy `backend/.env.example` to `backend/.env` and set your Supabase connection string and credentials:
- `DB_URL=jdbc:postgresql://<HOST>:<PORT>/postgres?sslmode=require&prepareThreshold=0`
- `DB_USERNAME=postgres.<PROJECT_REF>`
- `DB_PASSWORD=<YOUR_DB_PASSWORD>`

Hibernate (`ddl-auto: update`) automatically creates `users` and `driver_profiles` on startup (or you can run `backend/schema.sql` in the Supabase SQL Editor). On first startup, a Campus Safety Administrator account is seeded in the database (`admin@cit.edu` / `ByaHeroAdmin!2026`, configurable via env vars).

### 2. Run the Backend
```powershell
cd backend
# Load .env variables into PowerShell or set DB_URL, DB_USERNAME, DB_PASSWORD, then:
.\mvnw.cmd spring-boot:run
```

### 3. Run Automated Backend Tests
```powershell
cd backend
.\mvnw.cmd test
```

### 4. Run the Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.
