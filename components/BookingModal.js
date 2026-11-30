"use client";

import { useState } from "react";
import Link from "next/link";
import { getTeacher, formatINR, formatDate } from "@/lib/data";
import { useStore } from "./StoreProvider";

const methods = ["UPI", "Card", "Net banking", "Pay later"];

export default function BookingModal({ batch, onClose }) {
  const { addBooking } = useStore();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ student: "", email: "", phone: "", method: "UPI" });
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);

  if (!batch) return null;
  const t = getTeacher(batch.teacherId);
  const gst = Math.round(batch.fee * 0.18);
  const total = batch.fee + gst;

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const next = (e) => {
    e.preventDefault();
    if (!form.student.trim() || !/^\S+@\S+\.\S+$/.test(form.email) || form.phone.trim().length < 8) {
      setError("Please enter a name, a valid email and a phone number.");
      return;
    }
    setError("");
    setStep(2);
  };

  const confirm = () => {
    const b = addBooking({
      batchId: batch.id,
      student: form.student.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      amount: total,
      method: form.method,
      status: form.method === "Pay later" ? "Pending" : "Paid",
    });
    setDone(b);
    setStep(3);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>

        <div className="steps">
          {["Details", "Payment", "Confirmed"].map((s, i) => (
            <div key={s} className={`step ${step > i ? "on" : ""}`}><span>{i + 1}</span>{s}</div>
          ))}
        </div>

        <div className="modal-summary" style={{ background: t.gradient }}>
          <div>
            <div className="small" style={{ opacity: 0.85 }}>{t.emoji} {t.instrument} · {batch.level}</div>
            <h3>{batch.title}</h3>
            <div className="small" style={{ opacity: 0.9 }}>with {t.name} · {batch.days}, {batch.time}</div>
          </div>
        </div>

        {step === 1 && (
          <form onSubmit={next} className="form">
            <label>Student name<input value={form.student} onChange={update("student")} placeholder="e.g. Priya Sharma" /></label>
            <label>Email<input type="email" value={form.email} onChange={update("email")} placeholder="you@example.com" /></label>
            <label>Phone<input value={form.phone} onChange={update("phone")} placeholder="10-digit mobile number" /></label>
            {error && <p className="text-danger small">{error}</p>}
            <button className="btn btn-primary btn-block">Continue to payment →</button>
          </form>
        )}

        {step === 2 && (
          <div className="form">
            <div className="bill">
              <div className="row-between"><span>Batch fee ({batch.sessions} sessions)</span><span>{formatINR(batch.fee)}</span></div>
              <div className="row-between muted"><span>GST (18%)</span><span>{formatINR(gst)}</span></div>
              <div className="row-between bill-total"><span>Total</span><span>{formatINR(total)}</span></div>
            </div>
            <div className="small muted">Choose payment method (demo — no real payment is taken)</div>
            <div className="methods">
              {methods.map((m) => (
                <button type="button" key={m} className={`method ${form.method === m ? "on" : ""}`} onClick={() => setForm((f) => ({ ...f, method: m }))}>
                  {m}
                </button>
              ))}
            </div>
            <div className="row-gap">
              <button className="btn btn-ghost" onClick={() => setStep(1)}>← Back</button>
              <button className="btn btn-primary grow" onClick={confirm}>
                {form.method === "Pay later" ? "Reserve seat" : `Pay ${formatINR(total)}`}
              </button>
            </div>
          </div>
        )}

        {step === 3 && done && (
          <div className="form center">
            <div className="success-icon">✓</div>
            <h3>You're booked, {done.student.split(" ")[0]}!</h3>
            <p className="muted">
              Booking <strong>{done.id}</strong> · first class on {formatDate(batch.start)}.
              {done.status === "Pending" ? " Payment is pending — you can pay from the Payments dashboard." : " Payment received."}
            </p>
            <div className="row-gap" style={{ justifyContent: "center" }}>
              <Link href="/bookings" className="btn btn-primary">View my bookings</Link>
              <button className="btn btn-ghost" onClick={onClose}>Close</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
