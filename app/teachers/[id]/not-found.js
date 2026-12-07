import Link from "next/link";

// Shown when app/teachers/[id]/page.js calls notFound() for an unknown teacher id.
export default function TeacherNotFound() {
  return (
    <section className="container section-sm">
      <div className="panel card-body center error-box">
        <h1>Teacher not found</h1>
        <p className="muted">We could not find a music teacher with that ID.</p>
        <Link href="/teachers" className="btn btn-primary btn-sm">Browse all teachers</Link>
      </div>
    </section>
  );
}
