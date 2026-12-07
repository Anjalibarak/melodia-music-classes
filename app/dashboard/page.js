"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/StoreProvider";
import StatusPill from "@/components/StatusPill";
import Donut from "@/components/Donut";
import RevenueChart from "@/components/RevenueChart";
import ReceiptModal from "@/components/ReceiptModal";
import { formatINR, formatDate } from "@/lib/data";
import { downloadCSV } from "@/lib/csv";

export default function DashboardPage() {
  const router = useRouter();
  const { teachers, batches, bookings, makeups, updateMakeupStatus, markPaid, reset, user, ready } = useStore();
  const [filter, setFilter] = useState("All");
  const [receipt, setReceipt] = useState(null);
  const allowed = user?.role === "admin";

  useEffect(() => {
    if (!ready || allowed) return;
    router.replace(user ? "/not-allowed" : "/login");
  }, [ready, allowed, user, router]);

  const rows = useMemo(
    () =>
      bookings
        .map((bk) => {
          const batch = batches.find((b) => b.id === bk.batchId);
          if (!batch) return null;
          const teacher = teachers.find((t) => t.id === batch.teacherId) || { id: batch.teacherId, name: "" };
          return { ...bk, batch, teacher };
        })
        .filter(Boolean),
    [bookings, batches, teachers]
  );

  if (!allowed) {
    return (
      <section className="container section-sm">
        <div className="empty panel">Not allowed for this role.</div>
      </section>
    );
  }

  const paidOf = (r) => r.paidAmount ?? (r.status === "Paid" ? r.amount : 0);
  const dueOf = (r) => r.dueAmount ?? (r.status === "Pending" ? r.amount : 0);

  const collected = rows
    .filter((r) => r.status !== "Cancelled" && r.status !== "Refunded")
    .reduce((a, r) => a + paidOf(r), 0);
  const pending = rows
    .filter((r) => r.status === "Pending" || r.status === "Partial")
    .reduce((a, r) => a + dueOf(r), 0);
  // Sum actual refundAmount stored when bookings are cancelled.
  const refunded = rows.reduce((a, r) => a + (r.refundAmount || 0), 0);

  const byTeacher = teachers
    .map((t) => ({
      t,
      total: rows
        .filter((r) => r.teacher.id === t.id && r.status !== "Cancelled" && r.status !== "Refunded")
        .reduce((a, r) => a + paidOf(r), 0),
    }))
    .sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...byTeacher.map((x) => x.total));

  const visible = filter === "All" ? rows : rows.filter((r) => r.status === filter);

  // Analytics: overall batch fill rate and overdue/pending payments.
  const batchFill = batches.map((b) => {
    const taken = bookings.filter(
      (bk) => bk.batchId === b.id && bk.status !== "Cancelled" && bk.status !== "Refunded"
    ).length;
    const pct = b.seats ? Math.round((taken / b.seats) * 100) : 0;
    return { ...b, taken, pct };
  });
  const totalSeats = batchFill.reduce((sum, b) => sum + b.seats, 0);
  const totalTaken = batchFill.reduce((sum, b) => sum + b.taken, 0);

  const overdueRows = rows
    .filter((r) => r.status === "Pending" || r.status === "Partial")
    .map((r) => {
      const daysPending = Math.max(
        0,
        Math.floor((Date.now() - new Date(r.bookedOn + "T00:00:00").getTime()) / (1000 * 60 * 60 * 24))
      );
      return { ...r, daysPending, due: dueOf(r) };
    })
    .sort((a, b) => b.daysPending - a.daysPending);

  const exportTransactions = () => {
    const headers = [
      "Booking ID",
      "Student",
      "Email",
      "Batch",
      "Teacher",
      "Booked On",
      "Method",
      "Fee",
      "Discount",
      "GST",
      "Total",
      "Paid",
      "Due",
      "Refund",
      "Status",
    ];
    const csvRows = visible.map((r) => [
      r.id,
      r.student,
      r.email,
      r.batch.title,
      r.teacher.name,
      r.bookedOn,
      r.method,
      r.fee ?? r.batch.fee,
      r.discount ?? 0,
      r.gst ?? 0,
      r.amount,
      paidOf(r),
      dueOf(r),
      r.refundAmount ?? 0,
      r.status,
    ]);
    downloadCSV(`melodia-transactions-${filter.toLowerCase()}.csv`, headers, csvRows);
  };

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Payments & fees</h1>
          <p>Track collections, instalment dues, monthly revenue and refunds across all batches.</p>
        </div>
      </section>

      <section className="container section-sm">
        <div className="grid grid-4 stat-grid">
          <Kpi label="Total collected" value={formatINR(collected)} tone="accent" />
          <Kpi label="Pending / Due" value={formatINR(pending)} tone="warn" />
          <Kpi label="Refunded" value={formatINR(refunded)} tone="light" />
          <Kpi label="Bookings" value={rows.length} tone="light" />
        </div>

        <div className="dash-grid">
          <div className="panel card-body">
            <h2 className="h3">Monthly revenue trend</h2>
            <RevenueChart rows={rows} />
          </div>
          <div className="panel card-body">
            <h2 className="h3">Paid vs due</h2>
            <Donut paid={collected} pending={pending} label="collected" />
            <div className="legend">
              <span><i className="dot dot-accent" /> Paid ({formatINR(collected)})</span>
              <span><i className="dot dot-muted" /> Due ({formatINR(pending)})</span>
            </div>
          </div>
        </div>

        <div className="dash-grid">
          <div className="panel card-body">
            <h2 className="h3">Batch fill rate</h2>
            <div className="bars">
              {batchFill.map((b) => (
                <div key={b.id} className="bar-row">
                  <span className="bar-label" title={b.title}>{b.title}</span>
                  <div className="bar-track"><div className="bar-fill" style={{ width: `${b.pct}%` }} /></div>
                  <span className="bar-val">{b.taken}/{b.seats} ({b.pct}%)</span>
                </div>
              ))}
            </div>
          </div>
          <div className="panel card-body">
            <h2 className="h3">Overall capacity</h2>
            <Donut paid={totalTaken} pending={Math.max(0, totalSeats - totalTaken)} label="filled" />
            <div className="legend">
              <span><i className="dot dot-accent" /> Booked ({totalTaken})</span>
              <span><i className="dot dot-muted" /> Open ({Math.max(0, totalSeats - totalTaken)})</span>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="day-head">
            <h2 className="h3 m0">Overdue &amp; pending payments</h2>
            <span className="muted small">{overdueRows.length} due ({formatINR(pending)})</span>
          </div>
          {overdueRows.length === 0 ? (
            <div className="empty">All active bookings are paid in full.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Student</th><th>Batch</th><th>Booked on</th><th>Age</th><th>Balance due</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {overdueRows.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.student}</strong><div className="muted small">{r.email}</div></td>
                      <td>{r.batch.title}</td>
                      <td className="nowrap">{formatDate(r.bookedOn)}</td>
                      <td className="nowrap">
                        <span className={`pill ${r.daysPending >= 7 ? "pill-danger" : "pill-warn"}`}>
                          {r.daysPending}d pending
                        </span>
                      </td>
                      <td><strong>{formatINR(r.due)}</strong></td>
                      <td><StatusPill status={r.status} /></td>
                      <td className="nowrap">
                        <button className="btn btn-primary btn-xs" onClick={() => markPaid(r.id)}>
                          {r.status === "Partial" ? "Pay due" : "Mark paid"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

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

        <div className="panel">
          <div className="card-body row-between wrap">
            <h2 className="h3 m0">Transactions</h2>
            <div className="row-gap wrap">
              <div className="chips m0">
                {["All", "Paid", "Partial", "Pending", "Trial", "Refunded", "Cancelled"].map((f) => (
                  <button key={f} className={`chip ${filter === f ? "on" : ""}`} onClick={() => setFilter(f)}>{f}</button>
                ))}
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={exportTransactions}>
                Export CSV
              </button>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Student</th>
                  <th>Batch</th>
                  <th>Date</th>
                  <th>Method</th>
                  <th>Paid / Total</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const paid = paidOf(r);
                  const due = dueOf(r);
                  return (
                    <tr key={r.id}>
                      <td className="mono">{r.id}</td>
                      <td><strong>{r.student}</strong><div className="muted small">{r.email}</div></td>
                      <td>{r.batch.title}<div className="muted small">{r.teacher.name}</div></td>
                      <td className="nowrap">{formatDate(r.bookedOn)}</td>
                      <td>{r.method}</td>
                      <td className="nowrap">
                        <strong>{formatINR(paid)}</strong>
                        <span className="muted small"> / {formatINR(r.amount)}</span>
                        {due > 0 && <div className="small text-warn">Due: {formatINR(due)}</div>}
                        {r.refundAmount > 0 && <div className="small muted">Refund: {formatINR(r.refundAmount)}</div>}
                      </td>
                      <td><StatusPill status={r.status} /></td>
                      <td className="nowrap">
                        <div className="row-gap">
                          {(r.status === "Pending" || r.status === "Partial") && (
                            <button className="btn btn-primary btn-xs" onClick={() => markPaid(r.id)}>
                              {r.status === "Partial" ? "Pay due" : "Pay now"}
                            </button>
                          )}
                          {(r.status === "Paid" || r.status === "Partial") && (
                            <button className="btn btn-outline btn-xs" onClick={() => setReceipt(r)}>Receipt</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {visible.length === 0 && <tr><td colSpan={8} className="center muted">No transactions.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        <div className="panel">
          <div className="day-head">
            <h2 className="h3 m0">Make-up class requests</h2>
            <span className="muted small">{(makeups || []).length} request{(makeups || []).length === 1 ? "" : "s"}</span>
          </div>
          {(makeups || []).length === 0 ? (
            <div className="empty">No make-up requests yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Student</th><th>Batch</th><th>Missed date</th><th>Reason</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {makeups.map((m) => {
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
                          {m.status === "Pending" && (
                            <div className="row-gap">
                              <button className="btn btn-primary btn-xs" onClick={() => updateMakeupStatus(m.id, "Approved")}>Approve</button>
                              <button className="btn btn-outline btn-xs" onClick={() => updateMakeupStatus(m.id, "Rejected")}>Reject</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => reset()}>Refresh data</button>
        </div>
      </section>

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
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
