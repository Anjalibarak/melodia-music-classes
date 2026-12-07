// Segment loading state for /teachers/[id] while reading teacher details on the server.
export default function TeacherProfileLoading() {
  return (
    <section className="container section-sm">
      <div className="panel card-body center muted">Loading teacher profile…</div>
    </section>
  );
}
