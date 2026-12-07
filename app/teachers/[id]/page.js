import Link from "next/link";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import { getTeacherStats, getInitials } from "@/lib/data";
import TeacherProfileClient, { TeacherFavoriteButton } from "@/components/TeacherProfileClient";

export const dynamic = "force-dynamic";

// Dynamic metadata generated per teacher profile for SEO and browser tab titles.
export async function generateMetadata({ params }) {
  const { id } = await params;
  const db = await readDb();
  const teacher = db.teachers.find((item) => item.id === id);

  if (!teacher) {
    return { title: "Teacher Not Found" };
  }

  return {
    title: `${teacher.name} (${teacher.instrument})`,
    description: teacher.bio,
  };
}

// Server Component: reads teacher and batch seat counts on the server, calling notFound() for unknown IDs.
export default async function TeacherProfilePage({ params }) {
  const { id } = await params;
  const db = await readDb();
  const teacher = db.teachers.find((item) => item.id === id);

  if (!teacher) {
    notFound();
  }

  const myBatches = db.batches
    .filter((b) => b.teacherId === teacher.id)
    .map((b) => ({
      ...b,
      booked: db.bookings.filter(
        (bk) => bk.batchId === b.id && bk.status !== "Cancelled" && bk.status !== "Refunded"
      ).length,
    }));

  const { count, rating } = getTeacherStats(teacher);

  return (
    <>
      <section className="profile-hero">
        <div className="container">
          <Link href="/teachers" className="back">← All teachers</Link>
          <div className="row-between wrap">
            <div className="profile-main">
              <div className="avatar-circle xl" style={{ background: teacher.color || "var(--accent)" }}>
                {getInitials(teacher.name)}
              </div>
              <div>
                <span className="badge badge-soft">{teacher.instrument} teacher</span>
                <h1>{teacher.name}</h1>
                <p className="profile-sub">
                  {rating.toFixed(1)} / 5 ({count} reviews) · {teacher.experience} years · {teacher.languages.join(", ")}
                </p>
              </div>
            </div>
            <TeacherFavoriteButton teacherId={teacher.id} />
          </div>
        </div>
      </section>

      <TeacherProfileClient teacher={teacher} initialBatches={myBatches} />
    </>
  );
}
