"use client";

import { formatDate, formatINR } from "@/lib/data";

export default function ReceiptModal({ receipt, onClose }) {
  if (!receipt) return null;

  const fee = receipt.fee ?? receipt.batch.fee;
  const discount = receipt.discount ?? 0;
  const gst = receipt.gst ?? Math.round(Math.max(0, fee - discount) * 0.18);
  const total = receipt.amount ?? fee - discount + gst;
  const paid = receipt.paidAmount ?? (receipt.status === "Paid" ? total : 0);
  const due = receipt.dueAmount ?? Math.max(0, total - paid);
  const payments = Array.isArray(receipt.payments) ? receipt.payments : [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal receipt" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        <div className="brand"><span className="brand-mark">♪</span><span>Melodia</span></div>
        <h3>Payment receipt</h3>
        <ul className="facts">
          <li><span>Receipt no.</span><strong>{receipt.id}</strong></li>
          <li><span>Student</span><strong>{receipt.student}</strong></li>
          <li><span>Batch</span><strong>{receipt.batch.title}</strong></li>
          <li><span>Teacher</span><strong>{receipt.teacher.name}</strong></li>
          <li><span>Date</span><strong>{formatDate(receipt.bookedOn)}</strong></li>
          <li><span>Method</span><strong>{receipt.method}</strong></li>
          <li><span>Batch fee</span><strong>{formatINR(fee)}</strong></li>
          <li>
            <span>Discount{receipt.coupon ? ` (${receipt.coupon})` : ""}</span>
            <strong className={discount > 0 ? "text-ok" : ""}>-{formatINR(discount)}</strong>
          </li>
          <li><span>GST (18%)</span><strong>{formatINR(gst)}</strong></li>
          <li className="bill-total"><span>Total invoice</span><strong>{formatINR(total)}</strong></li>
          <li><span>Amount paid</span><strong>{formatINR(paid)}</strong></li>
          {due > 0 && <li><span>Balance due</span><strong className="text-warn">{formatINR(due)}</strong></li>}
        </ul>
        {payments.length > 0 && (
          <div className="bill" style={{ marginBottom: 14 }}>
            <div className="small"><strong>Payment history</strong></div>
            {payments.map((p, idx) => (
              <div key={idx} className="row-between small muted">
                <span>{formatDate(p.date)} · {p.method}</span>
                <strong>{formatINR(p.amount)}</strong>
              </div>
            ))}
          </div>
        )}
        <button className="btn btn-primary btn-block" onClick={() => window.print()}>Print receipt</button>
      </div>
    </div>
  );
}
