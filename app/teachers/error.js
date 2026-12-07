"use client";

import Link from "next/link";

export default function TeachersError({ error, reset }) {
  return (
    <section className="container section-sm">
      <div className="panel card-body center error-box">
        <h1>Could not load teachers</h1>
        <p className="muted small">{error?.message || "Please try again."}</p>
        <div className="row-gap" style={{ justifyContent: "center" }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => reset()}>
            Retry
          </button>
          <Link href="/" className="btn btn-outline btn-sm">Go home</Link>
        </div>
      </div>
    </section>
  );
}
