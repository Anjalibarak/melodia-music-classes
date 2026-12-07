import Link from "next/link";

// Root 404 page rendered when a URL does not match any route or notFound() is called.
export default function NotFound() {
  return (
    <section className="container section-sm">
      <div className="panel card-body center error-box">
        <h1>Page not found</h1>
        <p className="muted">The page you are looking for does not exist.</p>
        <div className="row-gap" style={{ justifyContent: "center" }}>
          <Link href="/" className="btn btn-primary btn-sm">Go to Home</Link>
          <Link href="/teachers" className="btn btn-outline btn-sm">Browse teachers</Link>
        </div>
      </div>
    </section>
  );
}
