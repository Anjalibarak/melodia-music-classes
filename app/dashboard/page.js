"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/StoreProvider";
import StatusPill from "@/components/StatusPill";
import { batches, getTeacher, teachers, formatINR, formatDate } from "@/lib/data";

export default function DashboardPage() {
  const router = useRouter();
  const { bookings, markPaid, reset, role, ready } = useStore();
  const [filter, setFilter] = useState("All");
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (ready && role !== "admin") router.replace("/not-allowed");
  }, [ready, role, router]);

  const rows = useMemo(
    () =>
      bookings.map((bk) => {
        const batch = batches.find((b) => b.id === bk.batchId);
        return { ...bk, batch, teacher: getTeacher(batch.teacherId) };
      }),
    [bookings]
  );

  if (role !== "admin") {
    return (
      <section className="container section-sm">
        <div className="empty panel">Not allowed for this role.</div>
      </section>
    );
  }

  const sum = (status) => rows.filter((r) => r.status === status).reduce((a, r) => a + r.amount, 0);
  const collected = sum("Paid");
  const pending = sum("Pending");
  // Sum actual refundAmount stored when bookings are cancelled.
  const refunded = rows.reduce((a, r) => a + (r.refundAmount || 0), 0);

  const byTeacher = teachers
    .map((t) => ({ t, total: rows.filter((r) => r.teacher.id === t.id && r.status === "Paid").reduce((a, r) => a + r.amount, 0) }))
    .sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...byTeacher.map((x) => x.total));

  const visible = filter === "All" ? rows : rows.filter((r) => r.status === filter);

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Payments & fees</h1>
          <p>Track collections, pending dues and refunds across all batches.</p>
        </div>
      </section>

      <section className="container section-sm">
        <div className="grid grid-4 stat-grid">
          <Kpi label="Total collected" value={formatINR(collected)} tone="accent" />
          <Kpi label="Pending dues" value={formatINR(pending)} tone="warn" />
          <Kpi label="Refunded" value={formatINR(refunded)} tone="light" />
          <Kpi label="Bookings" value={rows.length} tone="light" />
        </div>

        <div className="dash-grid">
          <div className="panel card-body">
            <h2 className="h3">Revenue by teacher</h2>
            <div className="bars">
              {byTeacher.map(({ t, total }) => (
                <div key={t.id} className="bar-row">
                  <span className="bar-label">{t.name.split(" ")[0]}</span>
                  <div className="bar-track"><div className="bar-fill" style={{ width: `${(total / max) * 100}%` }} /></div>
                  <span className="bar-val">{formatINR(total)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="panel card-body">
            <h2 className="h3">Collection rate</h2>
            <Donut paid={collected} pending={pending} />
            <div className="legend">
              <span><i className="dot dot-accent" /> Paid</span>
              <span><i className="dot dot-muted" /> Pending</span>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="card-body row-between wrap">
            <h2 className="h3 m0">Transactions</h2>
            <div className="chips m0">
              {["All", "Paid", "Pending", "Trial", "Refunded", "Cancelled"].map((f) => (
                <button key={f} className={`chip ${filter === f ? "on" : ""}`} onClick={() => setFilter(f)}>{f}</button>
              ))}
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Booking</th><th>Student</th><th>Batch</th><th>Date</th><th>Method</th><th>Amount</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.id}>
                    <td className="mono">{r.id}</td>
                    <td><strong>{r.student}</strong><div className="muted small">{r.email}</div></td>
                    <td>{r.batch.title}<div className="muted small">{r.teacher.name}</div></td>
                    <td>{formatDate(r.bookedOn)}</td>
                    <td>{r.method}</td>
                    <td><strong>{formatINR(r.amount)}</strong></td>
                    <td><StatusPill status={r.status} /></td>
                    <td className="nowrap">
                      {r.status === "Pending" ? (
                        <button className="btn btn-primary btn-xs" onClick={() => markPaid(r.id)}>Pay now</button>
                      ) : r.status === "Paid" ? (
                        <button className="btn btn-outline btn-xs" onClick={() => setReceipt(r)}>Receipt</button>
                      ) : null}
                    </td>
                  </tr>
                ))}
                {visible.length === 0 && <tr><td colSpan={8} className="center muted">No transactions.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => confirm("Reset all demo data?") && reset()}>Reset demo data</button>
        </div>
      </section>

      {receipt && (
        <div className="modal-backdrop" onClick={() => setReceipt(null)}>
          <div className="modal receipt" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setReceipt(null)} aria-label="Close">✕</button>
            <div className="brand"><span className="brand-mark">♪</span><span>Melodia</span></div>
            <h3>Payment receipt</h3>
            <ul className="facts">
              <li><span>Receipt no.</span><strong>{receipt.id}</strong></li>
              <li><span>Student</span><strong>{receipt.student}</strong></li>
              <li><span>Batch</span><strong>{receipt.batch.title}</strong></li>
              <li><span>Teacher</span><strong>{receipt.teacher.name}</strong></li>
              <li><span>Date</span><strong>{formatDate(receipt.bookedOn)}</strong></li>
              <li><span>Method</span><strong>{receipt.method}</strong></li>
              <li><span>Batch fee</span><strong>{formatINR(receipt.fee ?? receipt.batch.fee)}</strong></li>
              {receipt.discount > 0 && (
                <li>
                  <span>Discount{receipt.coupon ? ` (${receipt.coupon})` : ""}</span>
                  <strong className="text-ok">-{formatINR(receipt.discount)}</strong>
                </li>
              )}
              <li><span>GST (18%)</span><strong>{formatINR(receipt.gst ?? Math.round((receipt.fee ?? receipt.batch.fee) * 0.18))}</strong></li>
              <li className="bill-total"><span>Total paid</span><strong>{formatINR(receipt.amount)}</strong></li>
            </ul>
            <button className="btn btn-primary btn-block" onClick={() => window.print()}>Print receipt</button>
          </div>
        </div>
      )}
    </>
  );
}

function Kpi({ label, value, tone }) {
  return (
    <div className={`card stat kpi-${tone}`}>
      <div>
        <div className="small kpi-label">{label}</div>
        <div className="stat-value">{value}</div>
      </div>
    </div>
  );
}

function Donut({ paid, pending }) {
  const total = paid + pending || 1;
  const pct = Math.round((paid / total) * 100);
  const r = 52, c = 2 * Math.PI * r;
  return (
    <div className="donut">
      <svg viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#e5e7eb" strokeWidth="18" />
        <circle cx="70" cy="70" r={r} fill="none" stroke="#0f766e" strokeWidth="18"
          strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 70 70)" />
      </svg>
      <div className="donut-label"><strong>{pct}%</strong><span className="muted small">collected</span></div>
    </div>
  );
}
