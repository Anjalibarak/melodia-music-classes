"use client";

import { formatINR } from "@/lib/data";

// Simple monthly revenue bar chart built with plain divs (no chart library).
export default function RevenueChart({ rows }) {
  const byMonth = {};
  for (const r of rows) {
    if (r.status === "Cancelled" || r.status === "Refunded") continue;
    const paid = r.paidAmount ?? (r.status === "Paid" ? r.amount : 0);
    if (paid <= 0) continue;
    const month = (r.bookedOn || "").slice(0, 7);
    if (!month) continue;
    byMonth[month] = (byMonth[month] || 0) + paid;
  }

  const entries = Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, total]) => ({
      month,
      label: new Date(month + "-01T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
      total,
    }));

  const max = Math.max(1, ...entries.map((e) => e.total));

  if (entries.length === 0) {
    return <p className="muted small">No paid bookings yet.</p>;
  }

  return (
    <div className="month-chart">
      {entries.map((e) => (
        <div key={e.month} className="month-col">
          <div className="month-val">{formatINR(e.total)}</div>
          <div className="month-track">
            <div className="month-bar" style={{ height: `${Math.max(8, Math.round((e.total / max) * 100))}%` }} />
          </div>
          <div className="month-label">{e.label}</div>
        </div>
      ))}
    </div>
  );
}
