"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/StoreProvider";
import StatusPill from "@/components/StatusPill";
import { getInitials, formatINR, formatDate, batchSessions } from "@/lib/data";
import { calculateRefund } from "@/lib/refund";

export default function BookingsPage() {
  const router = useRouter();
  const {
    teachers,
    batches,
    bookings,
    waitlist,
    attendance,
    makeups,
    progress,
    requestMakeup,
    markPaid,
    cancelBooking,
    user,
    ready,
  } = useStore();
  const [makeupNote, setMakeupNote] = useState({});

  const allowed = user?.role === "student";

  useEffect(() => {
    if (ready && !allowed) {
      router.replace(user ? "/not-allowed" : "/login");
    }
  }, [ready, allowed, user, router]);

  if (!allowed) {
    return (
      <section className="container section-sm">
        <div className="empty panel">Not allowed for this role.</div>
      </section>
    );
  }

  const cleanEmail = user.email.trim().toLowerCase();
  const mine = bookings.filter((b) => b.email.trim().toLowerCase() === cleanEmail);

  const myWaitlist = waitlist
    .filter((w) => w.email.trim().toLowerCase() === cleanEmail)
    .map((w) => {
      if (w.position) return w;
      const sameBatch = waitlist.filter((x) => x.batchId === w.batchId);
      const position = sameBatch.findIndex((x) => x.id === w.id) + 1;
      return { ...w, position };
    });

  const handleCancel = async (bk, batch) => {
    const { refundAmount, pct } = calculateRefund(bk, batch);
    const msg =
      bk.status === "Paid" || bk.status === "Partial"
        ? `Cancel booking for ${batch.title}?\nRefund amount: ${formatINR(refundAmount)} (${pct}% per cancellation policy).`
        : `Cancel booking for ${batch.title}?`;
    if (confirm(msg)) await cancelBooking(bk.id);
  };

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>My bookings</h1>
          <p>Bookings for {user.name} ({user.email}) — schedule, attendance and fee status.</p>
        </div>
      </section>
      <section className="container section-sm">
        {myWaitlist.length > 0 && (
          <div className="stack">
            <h2 className="h3 m0">Waitlist</h2>
            {myWaitlist.map((w) => {
              const batch = batches.find((b) => b.id === w.batchId);
              if (!batch) return null;
              const t = teachers.find((item) => item.id === batch.teacherId) || { name: "", color: "var(--accent)" };
              return (
                <div key={w.id} className="panel booking-row">
                  <span className="avatar-circle" style={{ background: t.color || "var(--accent)" }}>
                    {getInitials(t.name)}
                  </span>
                  <div className="grow">
                    <div className="row-gap">
                      <h3 className="m0">{batch.title}</h3>
                      <span className="pill pill-warn">Waitlist #{w.position}</span>
                    </div>
                    <div className="muted small">
                      {w.student} · with {t.name} · {batch.days}, {batch.time}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mine.length === 0 && myWaitlist.length === 0 ? (
          <div className="empty panel">
            No bookings yet. <Link href="/batches" className="link">Browse batches →</Link>
          </div>
        ) : (
          <div className="stack">
            {mine.map((bk) => {
              const batch = batches.find((b) => b.id === bk.batchId);
              if (!batch) return null;
              const t = teachers.find((item) => item.id === batch.teacherId) || { name: "", color: "var(--accent)" };
              const map = attendance[bk.id] || {};
              const marks = Object.values(map);
              const present = marks.filter((m) => m === "present").length;
              const pct = marks.length ? Math.round((present / marks.length) * 100) : null;
              const lowAtt = marks.length >= 3 && pct < 75;
              const absentDates = Object.entries(map)
                .filter(([, val]) => val === "absent")
                .map(([date]) => date);
              const sessions = batchSessions(batch);
              const inactive = bk.status === "Cancelled" || bk.status === "Refunded";
              const bookingProgress = (progress || []).filter((p) => p.bookingId === bk.id);

              return (
                <div key={bk.id} className={`panel booking-card-row ${inactive ? "dim" : ""}`}>
                  <div className="booking-row" style={{ padding: 0 }}>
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
                        {bk.status === "Refunded" && bk.refundAmount > 0 ? ` · Refunded ${formatINR(bk.refundAmount)}` : ""}
                      </div>
                    </div>
                    <div className="booking-stats">
                      <div>
                        <span className="muted small">Attendance</span>
                        {pct === null ? (
                          <span className="pill pill-muted">No classes yet</span>
                        ) : (
                          <span className={`pill ${pct >= 75 ? "pill-ok" : "pill-danger"}`}>
                            {pct}%
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="muted small">Amount</span>
                        <strong>{formatINR(bk.amount)}</strong>
                        {bk.status === "Partial" && (
                          <span className="small text-warn">
                            Paid {formatINR(bk.paidAmount || 0)} · Due {formatINR(bk.dueAmount || 0)}
                          </span>
                        )}
                      </div>
                    </div>
                    {!inactive && (
                      <div className="row-gap">
                        {(bk.status === "Pending" || bk.status === "Partial") && (
                          <button className="btn btn-primary btn-sm" onClick={() => markPaid(bk.id)}>
                            {bk.status === "Partial" ? "Pay due" : "Pay now"}
                          </button>
                        )}
                        <button className="btn btn-ghost btn-sm" onClick={() => handleCancel(bk, batch)}>
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  {lowAtt && (
                    <div className="warn-banner small">
                      Low attendance warning: {pct}% across {marks.length} marked sessions (minimum 75% recommended).
                    </div>
                  )}

                  {bookingProgress.length > 0 && (
                    <div className="progress-box">
                      <div className="small"><strong>Teacher progress notes</strong></div>
                      <div className="stack-xs" style={{ marginTop: 6 }}>
                        {bookingProgress.map((p) => (
                          <div key={p.id} className="progress-item">
                            <div className="row-between wrap">
                              <strong>{p.topic}</strong>
                              <span className="pill pill-muted">Rating: {p.rating}/5</span>
                            </div>
                            <div className="muted small">
                              {p.remarks} · {p.addedBy} ({formatDate(p.date)})
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {!inactive && absentDates.length > 0 && (
                    <div className="makeup-box">
                      <div className="small"><strong>Missed sessions (make-up requests):</strong></div>
                      <div className="stack" style={{ gap: 8, marginTop: 6 }}>
                        {absentDates.map((d) => {
                          const existing = (makeups || []).find(
                            (m) => m.bookingId === bk.id && m.sessionDate === d
                          );
                          const key = `${bk.id}-${d}`;
                          return (
                            <div key={d} className="row-between wrap" style={{ gap: 8 }}>
                              <span className="small">{formatDate(d)}</span>
                              {existing ? (
                                <span className={`pill ${existing.status === "Approved" ? "pill-ok" : existing.status === "Rejected" ? "pill-muted" : "pill-warn"}`}>
                                  Make-up: {existing.status}
                                </span>
                              ) : (
                                <div className="row-gap">
                                  <input
                                    className="mini-input"
                                    placeholder="Reason (optional)"
                                    value={makeupNote[key] || ""}
                                    onChange={(e) => setMakeupNote((n) => ({ ...n, [key]: e.target.value }))}
                                  />
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-xs"
                                    onClick={() =>
                                      requestMakeup({
                                        bookingId: bk.id,
                                        batchId: bk.batchId,
                                        student: bk.student,
                                        sessionDate: d,
                                        reason: makeupNote[key] || "",
                                      })
                                    }
                                  >
                                    Request make-up
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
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
