"use client";

import Link from "next/link";
import { formatINR, getInitials, getTeacherStats } from "@/lib/data";
import { useStore } from "./StoreProvider";

// Row layout for the Teachers directory and Home page teacher list.
export default function TeacherRow({ t, selected = false, compareDisabled = false, onToggleCompare }) {
  const { reviews, favorites, toggleFavorite } = useStore();
  const extra = (reviews || []).filter((r) => r.teacherId === t.id);
  const { rating, count } = getTeacherStats(t, extra);
  const isSaved = (favorites || []).includes(t.id);

  return (
    <div className="teacher-row">
      {onToggleCompare && (
        <label className="compare-check" title="Select to compare (up to 3)">
          <input
            type="checkbox"
            checked={selected}
            disabled={compareDisabled && !selected}
            onChange={() => onToggleCompare(t.id)}
          />
        </label>
      )}
      <span className="avatar-circle" style={{ background: t.color || "var(--accent)" }}>
        {getInitials(t.name)}
      </span>
      <div className="grow">
        <div className="row-gap">
          <Link href={`/teachers/${t.id}`} className="teacher-name-link">{t.name}</Link>
          <span className="tag">{t.instrument}</span>
        </div>
        <div className="muted small">
          {t.experience} yrs exp · {t.specialties.join(", ")} · Available {t.availability.join(", ")}
        </div>
      </div>
      <div className="teacher-row-meta">
        <span className="rating-text">{rating.toFixed(1)} / 5 ({count})</span>
        <strong>{formatINR(t.price)}<span className="muted small"> / session</span></strong>
        <button
          type="button"
          className={`btn btn-xs ${isSaved ? "btn-primary" : "btn-outline"}`}
          onClick={() => toggleFavorite(t.id)}
        >
          {isSaved ? "Saved" : "Save"}
        </button>
        <Link href={`/teachers/${t.id}`} className="btn btn-outline btn-sm">View profile</Link>
      </div>
    </div>
  );
}
