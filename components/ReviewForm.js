"use client";

import { useState } from "react";
import { useStore } from "./StoreProvider";

// Form to submit a review using the authenticated student's session identity.
export default function ReviewForm({ teacherId }) {
  const { addReview, user } = useStore();
  const [stars, setStars] = useState("5");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  if (!user || user.role !== "student") {
    return (
      <p className="muted small m0">
        Sign in with a student account that has an active booking to post a review.
      </p>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSavedMsg("");
    if (!text.trim()) {
      setError("Please write a review comment.");
      return;
    }
    const res = await addReview({ teacherId, stars, text });
    if (res?.error) {
      setError(res.error);
      return;
    }
    setStars("5");
    setText("");
    setSavedMsg("Thank you! Your review has been added.");
  };

  return (
    <form onSubmit={submit} className="form review-form" noValidate>
      <div className="row-between wrap">
        <h3 className="h3 m0">Add a review</h3>
        <span className="muted small">Posting as {user.name} ({user.email})</span>
      </div>
      <div className="review-form-row">
        <label>
          Rating
          <select value={stars} onChange={(e) => setStars(e.target.value)}>
            <option value="5">5 / 5</option>
            <option value="4">4 / 5</option>
            <option value="3">3 / 5</option>
            <option value="2">2 / 5</option>
            <option value="1">1 / 5</option>
          </select>
        </label>
        <label className="grow">
          Comment
          <textarea
            rows={2}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
              setSavedMsg("");
            }}
            placeholder="Share what you liked about the classes..."
          />
        </label>
      </div>
      {error && <p className="text-danger small m0">{error}</p>}
      {savedMsg && <p className="text-ok small m0">{savedMsg}</p>}
      <div>
        <button className="btn btn-primary btn-sm">Post review</button>
      </div>
    </form>
  );
}
