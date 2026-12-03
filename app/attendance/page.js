"use client";

import { useMemo, useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { batches, getTeacher, batchSessions } from "@/lib/data";

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function AttendancePage() {
  const { bookings, attendance, setAttendance } = useStore();
  const [batchId, setBatchId] = useState("b1");
  const batch = batches.find((b) => b.id === batchId);
  const t = getTeacher(batch.teacherId);
  const sessions = useMemo(() => batchSessions(batch), [batch]);
  const today = todayISO();

  // Only real active bookings appear in the attendance register.
  const roster = useMemo(
    () =>
      bookings
        .filter((b) => b.batchId === batchId && b.status !== "Cancelled" && b.status !== "Refunded")
        .map((b) => ({ id: b.id, name: b.student })),
    [bookings, batchId]
  );

  const stats = (id) => {
    const marks = Object.values(attendance[id] || {});
    const p = marks.filter((m) => m === "present").length;
    return { p, total: marks.length, pct: marks.length ? Math.round((p / marks.length) * 100) : null };
  };

  const allMarks = roster.flatMap((r) => Object.values(attendance[r.id] || {}));
  const overall = allMarks.length ? Math.round((allMarks.filter((m) => m === "present").length / allMarks.length) * 100) : 0;
  const sessionsHeld = sessions.filter((d) => roster.some((r) => attendance[r.id]?.[d])).length;

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow light">Attendance</span>
          <h1>Attendance register</h1>
          <p>Mark students present or absent for past or today&apos;s sessions. Click a cell to cycle: blank → ✓ present → ✕ absent → blank.</p>
        </div>
      </section>
      <section className="container section-sm">
        <div className="toolbar card">
          <label className="filter grow">
            <span>Batch</span>
            <select value={batchId} onChange={(e) => setBatchId(e.target.value)}>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>{b.title} — {getTeacher(b.teacherId).name}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-4 stat-grid">
          <Stat label="Students" value={roster.length} icon="👥" />
          <Stat label="Sessions held" value={`${sessionsHeld}/${sessions.length}`} icon="📅" />
          <Stat label="Avg attendance" value={overall + "%"} icon="📈" />
          <Stat label="Teacher" value={t.name.split(" ")[0]} icon={t.emoji} />
        </div>

        <div className="card table-wrap">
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
                            {v === "present" ? "✓" : v === "absent" ? "✕" : ""}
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
        <p className="muted small">Students below 75% attendance are highlighted in red. Future dates are disabled.</p>
      </section>
    </>
  );
}

function Stat({ label, value, icon }) {
  return (
    <div className="card stat">
      <span className="stat-icon">{icon}</span>
      <div>
        <div className="muted small">{label}</div>
        <div className="stat-value">{value}</div>
      </div>
    </div>
  );
}
