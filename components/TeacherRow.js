"use client";

import Link from "next/link";
import { formatINR, getInitials, getTeacherStats } from "@/lib/data";

// Row layout for the Teachers directory and Home page teacher list.
export default function TeacherRow({ t }) {
  const { rating, count } = getTeacherStats(t);
  return (
    <div className="teacher-row">
      <span className="avatar-circle" style={{ background: t.color || "var(--accent)" }}>
        {getInitials(t.name)}
      </span>
      <div className="grow">
        <div className="row-gap">
          <Link href={`/teachers/${t.id}`} className="teacher-name-link">{t.name}</Link>
          <span className="tag">{t.instrument}</span>
        </div>
        <div className="muted small">
          {t.experience} yrs exp · {t.specialties.join(", ")}
        </div>
      </div>
      <div className="teacher-row-meta">
        <span className="rating-text">{rating.toFixed(1)} / 5 ({count})</span>
        <strong>{formatINR(t.price)}<span className="muted small"> / session</span></strong>
        <Link href={`/teachers/${t.id}`} className="btn btn-outline btn-sm">View profile</Link>
      </div>
    </div>
  );
}
