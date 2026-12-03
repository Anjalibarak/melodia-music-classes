"use client";

import Link from "next/link";
import { useStore } from "@/components/StoreProvider";
import StatusPill from "@/components/StatusPill";
import { batches, getTeacher, getInitials, formatINR, formatDate, batchSessions } from "@/lib/data";

export default function BookingsPage() {
  const { bookings, attendance, cancelBooking, studentEmail, setStudentEmail } = useStore();
  const cleanEmail = studentEmail.trim().toLowerCase();
  const mine = cleanEmail
    ? bookings.filter((b) => b.email.trim().toLowerCase() === cleanEmail)
    : [];

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>My bookings</h1>
          <p>All the batches you have booked, with schedule, attendance and payment status.</p>
        </div>
      </section>
      <section className="container section-sm">
        <div className="toolbar panel">
          <label className="filter grow">
            <span>Enter the email you booked with</span>
            <input
              type="email"
              className="search"
              placeholder="e.g. priya@example.com"
              value={studentEmail}
              onChange={(e) => setStudentEmail(e.target.value)}
            />
          </label>
          {studentEmail && (
            <button className="btn btn-ghost btn-sm" onClick={() => setStudentEmail("")}>
              Clear
            </button>
          )}
        </div>

        {!cleanEmail ? (
          <div className="empty panel">
            Enter the email you used while booking to view your batches.
          </div>
        ) : mine.length === 0 ? (
          <div className="empty panel">
            No bookings found for <strong>{studentEmail}</strong>. <Link href="/batches" className="link">Browse batches →</Link>
          </div>
        ) : (
          <div className="stack">
            {mine.map((bk) => {
              const batch = batches.find((b) => b.id === bk.batchId);
              const t = getTeacher(batch.teacherId);
              const marks = Object.values(attendance[bk.id] || {});
              const present = marks.filter((m) => m === "present").length;
              const pct = marks.length ? Math.round((present / marks.length) * 100) : null;
              const sessions = batchSessions(batch);
              const inactive = bk.status === "Cancelled" || bk.status === "Refunded";
              return (
                <div key={bk.id} className={`panel booking-row ${inactive ? "dim" : ""}`}>
                  <span className="avatar-circle" style={{ background: t.color || "var(--accent)" }}>
                    {getInitials(t.name)}
                  </span>
                  <div className="grow">
                    <div className="row-gap">
                      <h3 className="m0">{batch.title}</h3>
                      <StatusPill status={bk.status} />
                    </div>
                    <div className="muted small">
                      {bk.student} · with {t.name} · {batch.days}, {batch.time} · {batch.mode}
                    </div>
                    <div className="muted small">
                      {bk.id} · {sessions.length} sessions, {formatDate(sessions[0])} – {formatDate(sessions[sessions.length - 1])}
                    </div>
                  </div>
                  <div className="booking-stats">
                    <div><span className="muted small">Attendance</span><strong>{pct === null ? "—" : pct + "%"}</strong></div>
                    <div><span className="muted small">Amount</span><strong>{formatINR(bk.amount)}</strong></div>
                  </div>
                  {!inactive && (
                    <button className="btn btn-ghost btn-sm" onClick={() => confirm("Cancel this booking?") && cancelBooking(bk.id)}>
                      Cancel
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
