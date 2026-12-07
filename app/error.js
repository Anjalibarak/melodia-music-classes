"use client";

import Link from "next/link";

// Next.js Error Boundary: must be a Client Component so it can offer a reset() retry button.
export default function GlobalError({ error, reset }) {
  return (
    <section className="container section-sm">
      <div className="panel card-body center error-box">
        <h1>Something went wrong</h1>
        <p className="muted small">{error?.message || "An unexpected error occurred."}</p>
        <div className="row-gap" style={{ justifyContent: "center" }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => reset()}>
            Try again
          </button>
          <Link href="/" className="btn btn-outline btn-sm">Go home</Link>
        </div>
      </div>
    </section>
  );
}
