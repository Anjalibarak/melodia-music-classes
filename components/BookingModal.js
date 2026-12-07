"use client";

import { useState } from "react";
import Link from "next/link";
import { formatINR, formatDate } from "@/lib/data";
import { validateCoupon } from "@/lib/coupons";
import { validateStudentInput } from "@/lib/validate";
import { useStore } from "./StoreProvider";
import WaitlistModal from "./WaitlistModal";

const methods = ["UPI", "Card", "Net banking", "Pay later"];

export default function BookingModal({ batch, onClose }) {
  const { addBooking, seatsTaken, bookings, teachers, user } = useStore();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    student: user?.role === "student" ? user.name : "",
    email: user?.role === "student" ? user.email : "",
    phone: "",
    method: "UPI",
    trial: false,
    instalment: false,
  });
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState({ code: "", discount: 0, label: "" });
  const [couponMsg, setCouponMsg] = useState("");
  const [simulateFail, setSimulateFail] = useState(false);
  const [paymentFailed, setPaymentFailed] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [done, setDone] = useState(null);

  if (!batch) return null;

  // Switch to waitlist mode automatically when the batch has no open seats.
  const full = seatsTaken(batch.id) >= batch.seats;
  if (full && !done) {
    return <WaitlistModal batch={batch} onClose={onClose} />;
  }

  const t = teachers.find((item) => item.id === batch.teacherId) || { name: "", instrument: "" };
  const fee = form.trial ? 0 : batch.fee;
  const discount = form.trial ? 0 : appliedCoupon.discount;
  const discountedFee = Math.max(0, fee - discount);
  const gst = Math.round(discountedFee * 0.18);
  const total = discountedFee + gst;

  const isPayLater = !form.trial && form.method === "Pay later";
  const isPartial = !form.trial && !isPayLater && form.instalment;
  const payNow = form.trial ? 0 : isPayLater ? 0 : isPartial ? Math.round(total / 2) : total;
  const dueLater = Math.max(0, total - payNow);

  const update = (k) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: val }));
    setErrors((err) => ({ ...err, [k]: "" }));
    setSubmitError("");
    setPaymentFailed(false);
  };

  const next = (e) => {
    e.preventDefault();
    const check = validateStudentInput(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setSubmitError("");
    setStep(2);
  };

  const applyCoupon = () => {
    const res = validateCoupon(couponInput, batch.fee, form.email, bookings);
    if (!res.valid) {
      setAppliedCoupon({ code: "", discount: 0, label: "" });
      setCouponMsg(res.error);
      return;
    }
    setAppliedCoupon({ code: res.code, discount: res.discount, label: res.label });
    setCouponMsg(res.code ? `Applied ${res.label}` : "");
  };

  const confirm = async () => {
    // Simulated payment failure: show error and Retry button, save nothing.
    if (!form.trial && !isPayLater && simulateFail) {
      setPaymentFailed(true);
      return;
    }
    setPaymentFailed(false);

    const status = form.trial
      ? "Trial"
      : isPayLater
      ? "Pending"
      : isPartial
      ? "Partial"
      : "Paid";

    const res = await addBooking({
      batchId: batch.id,
      student: form.student.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      fee,
      discount,
      coupon: form.trial ? "" : appliedCoupon.code,
      gst,
      amount: total,
      paidAmount: payNow,
      dueAmount: dueLater,
      instalment: isPartial,
      method: form.trial ? "Free trial" : form.method,
      status,
    });
    if (res?.error) {
      setSubmitError(res.error);
      return;
    }
    setDone(res);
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

        <div className="modal-summary">
          <div>
            <div className="small muted">{t.instrument} · {batch.level}</div>
            <h3>{batch.title}</h3>
            <div className="small muted">with {t.name} · {batch.days}, {batch.time}</div>
          </div>
        </div>

        {step === 1 && (
          <form onSubmit={next} className="form" noValidate>
            <label>
              Student name
              <input value={form.student} onChange={update("student")} placeholder="e.g. Priya Sharma" />
              {errors.student && <span className="text-danger small">{errors.student}</span>}
            </label>
            <label>
              Email
              <input
                type="email"
                value={form.email}
                readOnly={user?.role === "student"}
                onChange={update("email")}
                placeholder="you@example.com"
              />
              {errors.email && <span className="text-danger small">{errors.email}</span>}
            </label>
            <label>
              Phone
              <input value={form.phone} onChange={update("phone")} placeholder="10-digit mobile number" maxLength={10} />
              {errors.phone && <span className="text-danger small">{errors.phone}</span>}
            </label>
            {batch.level === "Beginner" && (
              <label className="check-row">
                <input type="checkbox" checked={form.trial} onChange={update("trial")} />
                <span>Book free trial class instead (₹0, 1 session)</span>
              </label>
            )}
            <button className="btn btn-primary btn-block">Continue →</button>
          </form>
        )}

        {step === 2 && (
          <div className="form">
            {form.trial ? (
              <div className="bill">
                <div className="row-between"><span>Trial class</span><span>{formatINR(0)}</span></div>
                <div className="row-between bill-total"><span>Total</span><span>{formatINR(0)}</span></div>
              </div>
            ) : (
              <>
                <div className="row-gap">
                  <input
                    className="grow"
                    placeholder="Coupon code (FIRST10 or SIBLING5)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                  />
                  <button type="button" className="btn btn-outline btn-sm" onClick={applyCoupon}>
                    Apply
                  </button>
                </div>
                {couponMsg && (
                  <p className={`small m0 ${appliedCoupon.code ? "text-ok" : "text-danger"}`}>
                    {couponMsg}
                  </p>
                )}
                <div className="bill">
                  <div className="row-between"><span>Batch fee ({batch.sessions} sessions)</span><span>{formatINR(fee)}</span></div>
                  {discount > 0 && (
                    <div className="row-between text-ok">
                      <span>Discount ({appliedCoupon.code})</span>
                      <span>-{formatINR(discount)}</span>
                    </div>
                  )}
                  <div className="row-between muted"><span>GST (18%)</span><span>{formatINR(gst)}</span></div>
                  <div className="row-between bill-total"><span>Total</span><span>{formatINR(total)}</span></div>
                  {isPartial && (
                    <>
                      <div className="row-between small"><span>Pay now (50%)</span><strong>{formatINR(payNow)}</strong></div>
                      <div className="row-between small muted"><span>Due before 6th session</span><span>{formatINR(dueLater)}</span></div>
                    </>
                  )}
                </div>
                <div className="small muted">Choose payment method (demo — no real payment is taken)</div>
                <div className="methods">
                  {methods.map((m) => (
                    <button
                      type="button"
                      key={m}
                      className={`method ${form.method === m ? "on" : ""}`}
                      onClick={() => {
                        setForm((f) => ({ ...f, method: m }));
                        setPaymentFailed(false);
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                {!isPayLater && (
                  <>
                    <label className="check-row">
                      <input type="checkbox" checked={form.instalment} onChange={update("instalment")} />
                      <span>Pay in 2 instalments (50% now, 50% before 6th session)</span>
                    </label>
                    <label className="check-row">
                      <input
                        type="checkbox"
                        checked={simulateFail}
                        onChange={(e) => {
                          setSimulateFail(e.target.checked);
                          setPaymentFailed(false);
                        }}
                      />
                      <span>Simulate payment failure (demo)</span>
                    </label>
                  </>
                )}
              </>
            )}

            {paymentFailed && (
              <div className="warn-banner row-between">
                <span className="small">Payment failed (simulated error). Nothing was saved.</span>
                <button
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() => {
                    setSimulateFail(false);
                    setPaymentFailed(false);
                  }}
                >
                  Retry
                </button>
              </div>
            )}

            {submitError && <p className="text-danger small m0">{submitError}</p>}
            <div className="row-gap">
              <button className="btn btn-ghost" onClick={() => { setSubmitError(""); setPaymentFailed(false); setStep(1); }}>← Back</button>
              <button className="btn btn-primary grow" onClick={confirm}>
                {form.trial
                  ? "Confirm free trial"
                  : isPayLater
                  ? "Reserve seat"
                  : `Pay ${formatINR(payNow)}`}
              </button>
            </div>
          </div>
        )}

        {step === 3 && done && (
          <div className="form center">
            <div className="success-icon">✓</div>
            <h3>{done.status === "Trial" ? "Trial booked!" : `You're booked, ${done.student.split(" ")[0]}!`}</h3>
            <p className="muted">
              Booking <strong>{done.id}</strong> · first class on {formatDate(batch.start)}.
              {done.status === "Trial"
                ? " Free trial confirmed."
                : done.status === "Partial"
                ? ` Paid ${formatINR(done.paidAmount)} now; ${formatINR(done.dueAmount)} due later.`
                : done.status === "Pending"
                ? " Payment is pending — you can settle it from the Payments dashboard."
                : " Payment received."}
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
