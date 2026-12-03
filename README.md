# Melodia – Music Class Booking Platform

Book instrument learning sessions with teacher profiles, weekly batch timetables, attendance tracking, and a payment dashboard.

Built using **JavaScript, React 19, Next.js 15 (App Router), HTML, and CSS** — no external database server required.

## Run in VS Code

1. Open this folder in VS Code (`melodia-music-classes`).
2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open http://localhost:3000 in your browser.

All bookings, waitlist entries, attendance marks, reviews, and make-up requests are saved by Next.js API routes (`app/api/*`) into a local JSON file (`db/data.json`), with a browser `localStorage` fallback when deployed on read-only serverless hosting.

## Portal Login & Security PINs

Open `/login` (or click **Student login** / **Staff PIN** in the navbar):
- **Student**: Sign in with `priya@example.com` / `melodia123`, or register a new student account.
- **Teacher Portal**: Select a teacher and enter Security PIN **`1122`**.
- **Admin Portal**: Enter Security PIN **`9900`**.

## Architecture Flow

```mermaid
flowchart LR
    UI["React Pages & Components (app/, components/)"] -->|fetch GET / POST / PATCH| API["Next.js API Routes (app/api/*)"]
    API -->|readDb / updateDb| JSON["Local JSON Store (db/data.json via lib/db.js)"]
    UI -->|UI Role & Filter Prefs| LS["Browser localStorage"]
```

## Project Structure

- `app/` – Next.js App Router pages and API route handlers.
- `components/` – Reusable client components, modals, tables, and charts.
- `lib/` – JavaScript helper functions and database utilities.
- `db/` – Local JSON data store.
- `report/` – SRS documentation and DFD diagrams.