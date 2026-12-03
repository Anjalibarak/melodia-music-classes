"use client";

import { useState } from "react";
import { useStore } from "./StoreProvider";

// Form to submit a review; verified against active bookings for this teacher.
export default function ReviewForm({ teacherId }) {
  const { addReview, studentEmail, user } = useStore();
  const [form, setForm] = useState({
    name: user?.role === "student" ? user.name : "",
    email: user?.role === "student" ? user.email : studentEmail || "",
    stars: "5",
    text: "",
  });
  const [error, setError] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  const update = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setError("");
    setSavedMsg("");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim()) || !form.text.trim()) {
      setError("Please fill in your name, booking email and review comment.");
      return;
    }
    const res = await addReview({ teacherId, ...form });
    if (res?.error) {
      setError(res.error);
      return;
    }
    setForm({ name: "", email: form.email, stars: "5", text: "" });
    setSavedMsg("Thank you! Your review has been added.");
  };

  return (
    <form onSubmit={submit} className="form review-form" noValidate>
      <h3 className="h3 m0">Add a review</h3>
      <p className="muted small m0">Enter the email used in an active booking with this teacher.</p>
      <div className="review-form-row">
        <label className="grow">
          Your name
          <input value={form.name} onChange={update("name")} placeholder="e.g. Priya Sharma" />
        </label>
        <label className="grow">
          Booking email
          <input type="email" value={form.email} onChange={update("email")} placeholder="you@example.com" />
        </label>
        <label>
          Rating
          <select value={form.stars} onChange={update("stars")}>
            <option value="5">5 / 5</option>
            <option value="4">4 / 5</option>
            <option value="3">3 / 5</option>
            <option value="2">2 / 5</option>
            <option value="1">1 / 5</option>
          </select>
        </label>
      </div>
      <label>
        Comment
        <textarea rows={2} value={form.text} onChange={update("text")} placeholder="Share what you liked about the classes..." />
      </label>
      {error && <p className="text-danger small m0">{error}</p>}
      {savedMsg && <p className="text-ok small m0">{savedMsg}</p>}
      <div>
        <button className="btn btn-primary btn-sm">Post review</button>
      </div>
    </form>
  );
}
