# ByaHERO — Increments 1 & 2: User Accounts, Auth, Profile Management & Password Recovery

A university campus peer-to-peer carpooling and commuter coordination system built with **React + Tailwind CSS** and **Java Spring Boot 3 + PostgreSQL (Supabase)**.

## Implemented Features (Increments 1 & 2)
1. **User Account Creation (`/register`, `POST /api/auth/register`)**:
   - Validates required fields (`fullName`, `institutionalEmail`, `phoneNumber`, `password`, `role`).
   - Highlights `@cit.edu` as recommended while accepting any valid email format.
   - Prevents duplicate accounts (`409 Conflict`).
   - Hashes passwords with **BCrypt** (strength 12) before database storage.
   - Assigns roles (`PASSENGER` or `DRIVER`; `ADMIN` cannot be self-registered).
   - For `DRIVER` accounts, collects Driver's License, OR/CR, Plate Number, and Vehicle details (SRS FR-1.2), encrypting license and OR/CR values at rest using **AES-256-GCM**.
2. **User Login & Logout (`/login`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`)**:
   - Authenticates against PostgreSQL credentials and displays clear error messages for invalid credentials (`401`).
   - Issues signed **JWT** tokens stored in **`HttpOnly; SameSite=Strict`** cookies (`byahero_auth`).
   - Terminates the session on logout by clearing the cookie.
3. **Role-Based Dashboards & RBAC**:
   - **Passenger Dashboard (`/passenger/dashboard`, `GET /api/passenger/dashboard`)**: Commuter overview, verified driver count, profile & security.
   - **Driver Dashboard (`/driver/dashboard`, `GET /api/driver/dashboard`, `PUT /api/driver/profile`)**: Vehicle & verification status (`PENDING`, `VERIFIED`, `REJECTED`), enforcing SRS FR-1.3 (ride posting locked until Admin verifies).
   - **Campus Safety Admin Dashboard (`/admin/dashboard`, `GET /api/admin/dashboard`, `PATCH /api/admin/drivers/{id}/verification`)**: Live user directory and Driver Verification Audit Queue to approve/reject drivers.
4. **User Profile Management (`GET /api/profile`, `PUT /api/profile`, `GET/PUT /api/users/{id}/profile`)**:
   - Authenticated users across all roles can view and edit their own `fullName` and `phoneNumber`.
   - Enforces ownership checks (`403 Forbidden` if attempting to access or modify another user's profile).
5. **Reset Password / Forgot Password (`/forgot-password`, `/reset-password`, `POST /api/auth/forgot-password`, `GET /api/auth/reset-password/validate`, `POST /api/auth/reset-password`)**:
   - Generates cryptographically random, single-use, 15-minute expiring recovery tokens (stored as SHA-256 hashes in `password_reset_tokens`).
   - Includes a local demo recovery preview link when SMTP is not configured (`EXPOSE_DEMO_RESET_TOKEN=true`).
6. **Change Password (`POST /api/auth/change-password`)**:
   - Requires verifying the current password, validates confirmation and password difference, hashes the new password with BCrypt, and immediately invalidates the previous password.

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
mvn spring-boot:run
```

### 3. Run the Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.
