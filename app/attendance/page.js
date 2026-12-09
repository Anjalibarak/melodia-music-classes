"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/StoreProvider";
import { batchSessions, formatDate } from "@/lib/data";
import { downloadCSV } from "@/lib/csv";

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function AttendancePage() {
  const router = useRouter();
  const {
    teachers,
    batches,
    bookings,
    attendance,
    setAttendance,
    makeups,
    updateMakeupStatus,
    progress,
    addProgress,
    user,
    teacherId,
    ready,
  } = useStore();
  const role = user?.role;
  const activeTeacherId = user?.teacherId || teacherId;
  const allowed = role === "teacher" || role === "admin";
  const findTeacher = (id) => teachers.find((item) => item.id === id) || { name: "" };

  const visibleBatches = useMemo(
    () => (role === "teacher" ? batches.filter((b) => b.teacherId === activeTeacherId) : batches),
    [batches, role, activeTeacherId]
  );

  const [batchId, setBatchId] = useState("b1");
  const [progBookingId, setProgBookingId] = useState("");
  const [progTopic, setProgTopic] = useState("");
  const [progRating, setProgRating] = useState("5");
  const [progRemarks, setProgRemarks] = useState("");
  const [progMsg, setProgMsg] = useState("");

  useEffect(() => {
    if (!ready || allowed) return;
    router.replace(user ? "/not-allowed" : "/login");
  }, [ready, allowed, user, router]);

  useEffect(() => {
    if (visibleBatches.length > 0 && !visibleBatches.some((b) => b.id === batchId)) {
      setBatchId(visibleBatches[0].id);
    }
  }, [visibleBatches, batchId]);

  const batch = visibleBatches.find((b) => b.id === batchId) || visibleBatches[0] || batches[0];
  const t = findTeacher(batch.teacherId);
  const sessions = useMemo(() => batchSessions(batch), [batch]);
  const today = todayISO();

  // Only real active bookings appear in the attendance register.
  const roster = useMemo(
    () =>
      bookings
        .filter((b) => b.batchId === batch.id && b.status !== "Cancelled" && b.status !== "Refunded")
        .map((b) => ({ id: b.id, name: b.student })),
    [bookings, batch]
  );

  if (!allowed) {
    return (
      <section className="container section-sm">
        <div className="empty panel">Not allowed for this role.</div>
      </section>
    );
  }

  const stats = (id) => {
    const marks = Object.values(attendance[id] || {});
    const p = marks.filter((m) => m === "present").length;
    return { p, total: marks.length, pct: marks.length ? Math.round((p / marks.length) * 100) : null };
  };

  const allMarks = roster.flatMap((r) => Object.values(attendance[r.id] || {}));
  const overall = allMarks.length ? Math.round((allMarks.filter((m) => m === "present").length / allMarks.length) * 100) : 0;
  const sessionsHeld = sessions.filter((d) => roster.some((r) => attendance[r.id]?.[d])).length;

  const exportCsv = () => {
    const headers = ["Booking ID", "Student", ...sessions, "Attendance %"];
    const rows = roster.map((r) => {
      const s = stats(r.id);
      const cells = sessions.map((d) => {
        const v = attendance[r.id]?.[d];
        return v === "present" ? "Present" : v === "absent" ? "Absent" : "";
      });
      return [r.id, r.name, ...cells, s.pct === null ? "-" : `${s.pct}%`];
    });
    downloadCSV(`attendance-${batch.id}.csv`, headers, rows);
  };

  const visibleBatchIds = new Set(visibleBatches.map((b) => b.id));
  const batchMakeups = (makeups || []).filter((m) => visibleBatchIds.has(m.batchId));
  const batchProgress = (progress || []).filter((p) => p.batchId === batch.id);
  const selectedProgBooking =
    roster.some((r) => r.id === progBookingId) ? progBookingId : roster[0]?.id || "";

  const submitProgress = async (e) => {
    e.preventDefault();
    setProgMsg("");
    if (!selectedProgBooking) {
      setProgMsg("No active student in this batch.");
      return;
    }
    const res = await addProgress({
      bookingId: selectedProgBooking,
      topic: progTopic,
      rating: Number(progRating),
      remarks: progRemarks,
    });
    if (res?.error) {
      setProgMsg(res.error);
      return;
    }
    setProgTopic("");
    setProgRating("5");
    setProgRemarks("");
    setProgMsg("Progress saved.");
  };

  // Per-batch attendance summary across all batches visible to the current teacher/admin.
  const batchSummaries = visibleBatches.map((b) => {
    const active = bookings.filter(
      (bk) => bk.batchId === b.id && bk.status !== "Cancelled" && bk.status !== "Refunded"
    );
    const marks = active.flatMap((bk) => Object.values(attendance[bk.id] || {}));
    const present = marks.filter((m) => m === "present").length;
    const pct = marks.length ? Math.round((present / marks.length) * 100) : null;
    const lowCount = active.filter((bk) => {
      const m = Object.values(attendance[bk.id] || {});
      if (m.length === 0) return false;
      const p = m.filter((x) => x === "present").length;
      return Math.round((p / m.length) * 100) < 75;
    }).length;
    return { batch: b, students: active.length, pct, lowCount };
  });

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Attendance register</h1>
          <p>
            Click a cell to cycle: blank → P (present) → A (absent) → blank. Future dates are locked.
            {role === "teacher" ? ` Showing batches for ${findTeacher(activeTeacherId).name}.` : ""}
          </p>
        </div>
      </section>
      <section className="container section-sm">
        <div className="toolbar panel">
          <label className="filter grow">
            <span>Batch</span>
            <select value={batch.id} onChange={(e) => setBatchId(e.target.value)}>
              {visibleBatches.map((b) => (
                <option key={b.id} value={b.id}>{b.title} — {findTeacher(b.teacherId).name}</option>
              ))}
            </select>
          </label>
          <button type="button" className="btn btn-outline btn-sm" onClick={exportCsv}>
            Export CSV
          </button>
        </div>

        <div className="summary-strip panel">
          <div><span className="muted small">Students</span><strong>{roster.length}</strong></div>
          <div><span className="muted small">Sessions held</span><strong>{sessionsHeld}/{sessions.length}</strong></div>
          <div><span className="muted small">Avg attendance</span><strong>{overall}%</strong></div>
          <div><span className="muted small">Teacher</span><strong>{t.name}</strong></div>
        </div>

        <div className="panel table-wrap">
          <table className="att-table">
            <thead>
              <tr>
                <th className="sticky">Student</th>
                {sessions.map((d, i) => (
                  <th key={d} title={d}>
                    <div className="small muted">S{i + 1}</div>
                    {new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </th>
                ))}
                <th>%</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((r) => {
                const s = stats(r.id);
                return (
                  <tr key={r.id}>
                    <td className="sticky">
                      <strong>{r.name}</strong>
                      <span className="muted small" style={{ marginLeft: 6 }}>{r.id}</span>
                    </td>
                    {sessions.map((d) => {
                      const v = attendance[r.id]?.[d];
                      const isFuture = d > today;
                      // Clear click cycle: blank -> present -> absent -> blank
                      const nextVal = !v ? "present" : v === "present" ? "absent" : null;
                      return (
                        <td key={d}>
                          <button
                            className={`att-cell ${v || ""} ${isFuture ? "future" : ""}`}
                            disabled={isFuture}
                            onClick={() => setAttendance(r.id, d, nextVal)}
                            title={isFuture ? "Future session cannot be marked yet" : "Click to cycle attendance"}
                            aria-label={`${r.name} ${d} ${isFuture ? "future" : v || "unmarked"}`}
                          >
                            {v === "present" ? "P" : v === "absent" ? "A" : ""}
                          </button>
                        </td>
                      );
                    })}
                    <td>
                      <span className={s.pct === null ? "muted" : s.pct >= 75 ? "text-ok" : "text-danger"}>
                        {s.pct === null ? "—" : s.pct + "%"}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {roster.length === 0 && (
                <tr><td colSpan={sessions.length + 2} className="muted center">No students in this batch yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="muted small m0">Students below 75% attendance are highlighted in red. Future dates are disabled.</p>

        <div className="panel">
          <div className="day-head">
            <h2 className="h3 m0">Per-batch attendance summary</h2>
            <span className="muted small">{batchSummaries.length} batch{batchSummaries.length === 1 ? "" : "es"}</span>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Batch</th><th>Schedule</th><th>Students</th><th>Avg attendance</th><th>Below 75%</th><th></th></tr>
              </thead>
              <tbody>
                {batchSummaries.map(({ batch: b, students, pct, lowCount }) => (
                  <tr key={b.id}>
                    <td><strong>{b.title}</strong></td>
                    <td className="muted small">{b.days} · {b.time}</td>
                    <td>{students}/{b.seats}</td>
                    <td>
                      {pct === null ? (
                        <span className="pill pill-muted">No marks yet</span>
                      ) : (
                        <span className={`pill ${pct >= 75 ? "pill-ok" : "pill-danger"}`}>{pct}%</span>
                      )}
                    </td>
                    <td>{lowCount > 0 ? <span className="text-danger">{lowCount}</span> : "0"}</td>
                    <td className="nowrap">
                      <button type="button" className="btn btn-outline btn-xs" onClick={() => setBatchId(b.id)}>
                        Open register
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <div className="day-head">
            <h2 className="h3 m0">Student progress — {batch.title}</h2>
            <span className="muted small">{batchProgress.length} entr{batchProgress.length === 1 ? "y" : "ies"}</span>
          </div>

          {roster.length === 0 ? (
            <div className="empty">No active students in this batch yet.</div>
          ) : (
            <div className="stack" style={{ marginTop: 12 }}>
              <form onSubmit={submitProgress} className="progress-form">
                <div className="form-cols-2">
                  <label>
                    Student
                    <select
                      value={selectedProgBooking}
                      onChange={(e) => setProgBookingId(e.target.value)}
                    >
                      {roster.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.id})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Rating (1–5)
                    <select value={progRating} onChange={(e) => setProgRating(e.target.value)}>
                      <option value="5">5 / 5 — Excellent</option>
                      <option value="4">4 / 5 — Good</option>
                      <option value="3">3 / 5 — Steady</option>
                      <option value="2">2 / 5 — Needs practice</option>
                      <option value="1">1 / 5 — Needs attention</option>
                    </select>
                  </label>
                </div>
                <div className="form-cols-2">
                  <label>
                    Topic covered
                    <input
                      value={progTopic}
                      onChange={(e) => { setProgTopic(e.target.value); setProgMsg(""); }}
                      placeholder="e.g. C major chord progression"
                    />
                  </label>
                  <label>
                    Remarks
                    <input
                      value={progRemarks}
                      onChange={(e) => setProgRemarks(e.target.value)}
                      placeholder="Short note on posture, rhythm, or homework"
                    />
                  </label>
                </div>
                <div className="row-between wrap">
                  <span className={progMsg === "Progress saved." ? "text-ok small" : "text-danger small"}>
                    {progMsg}
                  </span>
                  <button type="submit" className="btn btn-primary btn-xs">
                    Add progress
                  </button>
                </div>
              </form>

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Attendance</th>
                      <th>Progress notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roster.map((r) => {
                      const s = stats(r.id);
                      const items = batchProgress.filter((p) => p.bookingId === r.id);
                      return (
                        <tr key={r.id}>
                          <td>
                            <strong>{r.name}</strong>
                            <div className="muted small">{r.id}</div>
                          </td>
                          <td>
                            {s.pct === null ? (
                              <span className="pill pill-muted">No marks yet</span>
                            ) : (
                              <span className={`pill ${s.pct >= 75 ? "pill-ok" : "pill-danger"}`}>
                                {s.pct}% ({s.p}/{s.total})
                              </span>
                            )}
                          </td>
                          <td>
                            {items.length === 0 ? (
                              <span className="muted small">No progress notes yet</span>
                            ) : (
                              <div className="stack-xs">
                                {items.map((p) => (
                                  <div key={p.id} className="progress-item">
                                    <strong>{p.topic}</strong> · Rating: {p.rating}/5
                                    <div className="muted small">
                                      {p.remarks} ({formatDate(p.date)})
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="panel">
          <div className="day-head">
            <h2 className="h3 m0">Make-up class requests</h2>
            <span className="muted small">{batchMakeups.length} request{batchMakeups.length === 1 ? "" : "s"}</span>
          </div>
          {batchMakeups.length === 0 ? (
            <div className="empty">No make-up requests yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Batch</th>
                    <th>Missed date</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {batchMakeups.map((m) => {
                    const b = batches.find((item) => item.id === m.batchId);
                    return (
                      <tr key={m.id}>
                        <td><strong>{m.student}</strong><div className="muted small">{m.bookingId}</div></td>
                        <td>{b?.title}</td>
                        <td className="nowrap">{formatDate(m.sessionDate)}</td>
                        <td>{m.reason}</td>
                        <td>
                          <span className={`pill ${m.status === "Approved" ? "pill-ok" : m.status === "Rejected" ? "pill-muted" : "pill-warn"}`}>
                            {m.status}
                          </span>
                        </td>
                        <td className="nowrap">
                          {m.status === "Pending" && role === "admin" ? (
                            <div className="row-gap">
                              <button className="btn btn-primary btn-xs" onClick={() => updateMakeupStatus(m.id, "Approved")}>
                                Approve
                              </button>
                              <button className="btn btn-outline btn-xs" onClick={() => updateMakeupStatus(m.id, "Rejected")}>
                                Reject
                              </button>
                            </div>
                          ) : m.status === "Pending" ? (
                            <span className="muted small">Admin approval pending</span>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
