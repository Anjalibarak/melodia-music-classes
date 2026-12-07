import { Suspense } from "react";
import { readDb } from "@/lib/db";
import TeachersClient from "@/components/TeachersClient";

// Force dynamic rendering so the Server Component always reads latest JSON store data.
export const dynamic = "force-dynamic";

// Server Component: reads teachers on the server and passes them to TeachersClient for filtering.
export default async function TeachersPage() {
  const db = await readDb();

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Music teachers</h1>
          <p>Browse teachers, save favourites, or select up to 3 teachers to compare.</p>
        </div>
      </section>
      <Suspense fallback={<section className="container section-sm"><div className="panel card-body muted">Loading filters…</div></section>}>
        <TeachersClient initialTeachers={db.teachers} />
      </Suspense>
    </>
  );
}
