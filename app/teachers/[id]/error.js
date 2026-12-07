"use client";

import Link from "next/link";

export default function TeacherProfileError({ error, reset }) {
  return (
    <section className="container section-sm">
      <div className="panel card-body center error-box">
        <h1>Could not load teacher profile</h1>
        <p className="muted small">{error?.message || "Unexpected error loading teacher."}</p>
        <div className="row-gap" style={{ justifyContent: "center" }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => reset()}>
            Retry
          </button>
          <Link href="/teachers" className="btn btn-outline btn-sm">Back to teachers</Link>
        </div>
      </div>
    </section>
  );
}
