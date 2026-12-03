"use client";

import { use, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import BatchCard from "@/components/BatchCard";
import BookingModal from "@/components/BookingModal";
import ReviewForm from "@/components/ReviewForm";
import { useStore } from "@/components/StoreProvider";
import { getTeacher, getTeacherStats, getInitials, batches, formatINR } from "@/lib/data";

export default function TeacherProfile({ params }) {
  const { id } = use(params);
  const t = getTeacher(id);
  const { reviews: addedReviews, favorites, toggleFavorite } = useStore();
  const [booking, setBooking] = useState(null);
  if (!t) notFound();
  const myBatches = batches.filter((b) => b.teacherId === t.id);
  const extra = (addedReviews || []).filter((r) => r.teacherId === t.id);
  const { list: reviews, count, rating } = getTeacherStats(t, extra);
  const isSaved = (favorites || []).includes(t.id);

  return (
    <>
      <section className="profile-hero">
        <div className="container">
          <Link href="/teachers" className="back">← All teachers</Link>
          <div className="row-between wrap">
            <div className="profile-main">
              <div className="avatar-circle xl" style={{ background: t.color || "var(--accent)" }}>
                {getInitials(t.name)}
              </div>
              <div>
                <span className="badge badge-soft">{t.instrument} teacher</span>
                <h1>{t.name}</h1>
                <p className="profile-sub">{rating.toFixed(1)} / 5 ({count} reviews) · {t.experience} years · {t.languages.join(", ")}</p>
              </div>
            </div>
            <button
              type="button"
              className={`btn btn-sm ${isSaved ? "btn-primary" : "btn-outline"}`}
              onClick={() => toggleFavorite(t.id)}
            >
              {isSaved ? "Saved to favourites" : "Save teacher"}
            </button>
          </div>
        </div>
      </section>

      <section className="container section-sm profile-grid">
        <div className="stack">
          <div className="panel card-body">
            <h2 className="h3">About</h2>
            <p className="muted">{t.bio}</p>
            <div className="tags">{t.specialties.map((s) => <span key={s} className="tag">{s}</span>)}</div>
            <p className="muted small m0" style={{ marginTop: 10 }}>
              <strong>Teaching availability:</strong> {t.availability.join(", ")}
            </p>
          </div>

          <div>
            <h2 className="h3">Open batches</h2>
            {myBatches.length ? (
              <div className="grid grid-2">
                {myBatches.map((b) => <BatchCard key={b.id} batch={b} onBook={setBooking} />)}
              </div>
            ) : <div className="empty panel">No open batches right now.</div>}
          </div>

          <div className="panel card-body stack">
            <h2 className="h3 m0">Student reviews ({count})</h2>
            <div className="reviews">
              {reviews.map((r, idx) => (
                <div key={`${r.name}-${idx}`} className="review">
                  <div className="row-between"><strong>{r.name}</strong><span className="rating-text">{r.stars} / 5</span></div>
                  <p className="muted small">{r.text}</p>
                </div>
              ))}
            </div>
            <ReviewForm teacherId={t.id} />
          </div>
        </div>

        <aside className="panel card-body side">
          <div className="muted small">Per session</div>
          <div className="big-num">{formatINR(t.price)}</div>
          <ul className="facts">
            <li><span>Students taught</span><strong>{t.students}+</strong></li>
            <li><span>Experience</span><strong>{t.experience} yrs</strong></li>
            <li><span>Availability</span><strong>{t.availability.join(", ")}</strong></li>
            <li><span>Batches</span><strong>{myBatches.length}</strong></li>
            <li><span>Languages</span><strong>{t.languages.length}</strong></li>
          </ul>
          {myBatches[0] && (
            <button className="btn btn-primary btn-block" onClick={() => setBooking(myBatches[0])}>Book a batch</button>
          )}
        </aside>
      </section>

      {booking && <BookingModal batch={booking} onClose={() => setBooking(null)} />}
    </>
  );
}
