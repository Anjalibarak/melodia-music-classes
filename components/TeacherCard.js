import Link from "next/link";
import { formatINR, getInitials, getTeacherStats } from "@/lib/data";

export default function TeacherCard({ t }) {
  const { rating } = getTeacherStats(t);
  return (
    <div className="panel teacher-card">
      <div className="card-body">
        <div className="row-between">
          <span className="avatar-circle" style={{ background: t.color || "var(--accent)" }}>
            {getInitials(t.name)}
          </span>
          <span className="badge badge-soft">{t.instrument}</span>
        </div>
        <div className="row-between" style={{ marginTop: 12 }}>
          <h3 className="m0">{t.name}</h3>
          <span className="rating-text">{rating.toFixed(1)} / 5</span>
        </div>
        <p className="muted small">{t.experience} yrs experience · {t.students}+ students</p>
        <div className="tags">
          {t.specialties.map((s) => (
            <span key={s} className="tag">{s}</span>
          ))}
        </div>
        <div className="row-between card-foot">
          <span><strong>{formatINR(t.price)}</strong><span className="muted small"> / session</span></span>
          <Link href={`/teachers/${t.id}`} className="btn btn-outline btn-sm">View profile</Link>
        </div>
      </div>
    </div>
  );
}
