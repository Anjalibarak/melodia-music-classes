# Melodia — Music Class Booking Platform

Book instrument learning sessions with teacher profiles, weekly batch calendar, attendance tracking, and an admin payment dashboard. Built with **JavaScript, React 19, Next.js 15 (App Router), plain CSS, `jose`, and `bcryptjs`**, using a local JSON store (`db/data.json`) with no external database required.

## Setup & Run

1. Open this folder in VS Code (`melodia-music-classes`).
2. Install dependencies:

   ```bash
   npm install
   ```

3. *(Optional)* Set `AUTH_SECRET` in `.env.local` for signing session cookies in production (falls back to a demo secret locally).
4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open http://localhost:3000 (unauthenticated visitors are redirected to `/login`).

## Demo Credentials

Passwords are hashed with `bcryptjs` and stored in `db/data.json` (auto-created on first run):

| Role | Email | Password |
|---|---|---|
| **Student** | `priya@example.com` *(or `arjun@example.com`, `ishaan@example.com`)* | `student123` |
| **Teacher** | `aarav@melodia.edu`, `sara@melodia.edu`, `rohan@melodia.edu`, `meera@melodia.edu`, `kabir@melodia.edu`, `ananya@melodia.edu` | `teacher123` |
| **Admin** | `admin@melodia.edu` | `admin123` |

Students can also register a new account from the `/login` page.

## Architecture Diagram

```mermaid
flowchart TB
    Browser["Browser (Cookies + React UI)"] --> MW["Edge Middleware (middleware.js + jose)"]
    MW -->|Authenticated + Role Allowed| SC["Server Components (app/teachers, teachers/[id], batches)"]
    MW -->|Unauthenticated| Login["Route Group (auth)/login"]
    MW -->|Wrong Role| NotAllowed["/not-allowed"]
    SC -->|Initial Props| CC["Client Components (Filters, BookingModal, Charts, StoreProvider)"]
    CC -->|fetch + httpOnly Cookie| API["API Route Handlers (app/api/*)"]
    API -->|Role / Ownership Checks| DB["JSON Store (lib/db.js -> db/data.json)"]
    DB -->|Vercel Read-Only Host Fallback| TMP["/tmp + Client localStorage"]
```

## Next.js Concepts Used

- **App Router & File-based Routing**: Folder structure under `app/` maps directly to URLs (`/teachers`, `/batches`, `/bookings`, `/attendance`, `/dashboard`).
- **Server Components vs Client Components**: `app/teachers/page.js`, `app/teachers/[id]/page.js`, and `app/batches/page.js` run on the server reading `lib/db.js`, delegating only interactive filters/modals to small `"use client"` components (`TeachersClient`, `TeacherProfileClient`, `BatchesClient`).
- **Dynamic Routes & `generateMetadata`**: `app/teachers/[id]/page.js` generates per-teacher `<title>` and `<meta>` tags and calls `notFound()` for unknown IDs.
- **Route Groups**: `app/(auth)/login` uses its own `app/(auth)/layout.js` with no navbar while keeping the `/login` URL clean.
- **Special Files (`loading.js`, `error.js`, `not-found.js`)**: Configured at `app/`, `app/teachers/`, and `app/teachers/[id]/`.
- **Edge `middleware.js` + `jose` Cookies**: Verifies signed `httpOnly` JWT cookies before rendering protected routes (`/bookings` for students, `/attendance` for teachers/admin, `/dashboard` for admin).
- **API Route Handlers (`app/api/*`)**: Server endpoints for auth (`/api/auth/login`, `/logout`, `/me`) and CRUD with `401`/`403`/`400`/`404`/`409` status codes.
- **Built-in Optimisations**: `next/font/google` (`Inter`) in `app/layout.js` and `next/link` across navigation.

## Known Limitations

- **JSON file storage (`db/data.json`) is for college demo use only**: It works locally via `lib/db.js` and falls back to `/tmp` + browser `localStorage` on read-only serverless hosts like Vercel, so it is not a persistent multi-user production database.
- **Simulated payments**: All payment methods (UPI, Card, Net banking, Pay later, 2-instalment split, and "Simulate payment failure") are simulated in the app with no real payment gateway.
- **No email service**: Booking confirmations, waitlist promotions, and make-up updates appear in the UI rather than sending real emails.
