import Link from "next/link";

export default function TeachersNotFound() {
  return (
    <section className="container section-sm">
      <div className="panel card-body center error-box">
        <h1>Teachers list unavailable</h1>
        <p className="muted">No teacher records matched that route.</p>
        <Link href="/teachers" className="btn btn-primary btn-sm">All teachers</Link>
      </div>
    </section>
  );
}
