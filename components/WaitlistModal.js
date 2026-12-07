"use client";

import { useState } from "react";
import Link from "next/link";
import { formatDate } from "@/lib/data";
import { validateStudentInput } from "@/lib/validate";
import { useStore } from "./StoreProvider";

// Details-only modal used when a batch is full and the student joins the waitlist.
export default function WaitlistModal({ batch, onClose }) {
  const { joinWaitlist, teachers, user } = useStore();
  const [form, setForm] = useState({
    student: user?.role === "student" ? user.name : "",
    email: user?.role === "student" ? user.email : "",
    phone: "",
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [joined, setJoined] = useState(null);

  if (!batch) return null;
  const t = teachers.find((item) => item.id === batch.teacherId) || { name: "", instrument: "" };

  const update = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((err) => ({ ...err, [k]: "" }));
    setSubmitError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    const check = validateStudentInput(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    const res = await joinWaitlist({
      batchId: batch.id,
      student: form.student.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    });
    if (res?.error) {
      setSubmitError(res.error);
      return;
    }
    setJoined(res);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>

        <div className="modal-summary">
          <div>
            <div className="small muted">{t.instrument} · {batch.level} · Batch full</div>
            <h3>Join waitlist: {batch.title}</h3>
            <div className="small muted">with {t.name} · {batch.days}, {batch.time}</div>
          </div>
        </div>

        {!joined ? (
          <form onSubmit={submit} className="form" noValidate>
            <p className="muted small m0">
              No payment needed now. If a seat opens up, the first person on the waitlist is moved to a Pending booking automatically.
            </p>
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
            {submitError && <p className="text-danger small m0">{submitError}</p>}
            <button className="btn btn-primary btn-block">Join waitlist</button>
          </form>
        ) : (
          <div className="form center">
            <div className="success-icon">✓</div>
            <h3>Added to waitlist</h3>
            <p className="muted">
              You are at <strong>position #{joined.position}</strong> for {batch.title} (starts {formatDate(batch.start)}).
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
