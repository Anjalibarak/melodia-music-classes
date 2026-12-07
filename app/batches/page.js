import { readDb } from "@/lib/db";
import BatchesClient from "@/components/BatchesClient";

export const dynamic = "force-dynamic";

// Server Component: reads batches with live booked counts from lib/db.js on the server.
export default async function BatchesPage() {
  const db = await readDb();
  const batches = db.batches.map((b) => ({
    ...b,
    booked: db.bookings.filter(
      (bk) => bk.batchId === b.id && bk.status !== "Cancelled" && bk.status !== "Refunded"
    ).length,
  }));

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Weekly batch timetable</h1>
          <p>Batches grouped by weekday with live seat counts.</p>
        </div>
      </section>
      <BatchesClient initialBatches={batches} initialTeachers={db.teachers} />
    </>
  );
}
