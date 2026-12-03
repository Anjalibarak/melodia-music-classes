import Link from "next/link";
import { formatINR, getTeacherStats } from "@/lib/data";

export default function TeacherCard({ t }) {
  const { rating } = getTeacherStats(t);
  return (
    <div className="card teacher-card">
      <div className="teacher-cover" style={{ background: t.gradient }}>
        <span className="teacher-emoji">{t.emoji}</span>
        <span className="pill pill-light">{t.instrument}</span>
      </div>
      <div className="card-body">
        <div className="row-between">
          <h3>{t.name}</h3>
          <span className="rating">★ {rating.toFixed(1)}</span>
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
