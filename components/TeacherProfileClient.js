"use client";

import { useState } from "react";
import BatchCard from "@/components/BatchCard";
import BookingModal from "@/components/BookingModal";
import ReviewForm from "@/components/ReviewForm";
import { useStore } from "@/components/StoreProvider";
import { getTeacherStats, formatINR } from "@/lib/data";

// Small Client Component for the Save/Favourite button inside the Server-rendered profile hero.
export function TeacherFavoriteButton({ teacherId }) {
  const { favorites, toggleFavorite } = useStore();
  const isSaved = (favorites || []).includes(teacherId);

  return (
    <button
      type="button"
      className={`btn btn-sm ${isSaved ? "btn-primary" : "btn-outline"}`}
      onClick={() => toggleFavorite(teacherId)}
    >
      {isSaved ? "Saved to favourites" : "Save teacher"}
    </button>
  );
}

// Interactive section of the Teacher Profile (batches booking modal, reviews list + form, quick-book sidebar).
export default function TeacherProfileClient({ teacher, initialBatches }) {
  const { teachers, batches: storeBatches } = useStore();
  const [booking, setBooking] = useState(null);

  const liveTeacher = teachers.find((item) => item.id === teacher.id) || teacher;
  const myBatches = (storeBatches?.length ? storeBatches : initialBatches).filter(
    (b) => b.teacherId === teacher.id
  );
  const { list: reviews, count } = getTeacherStats(liveTeacher);

  return (
    <>
      <section className="container section-sm profile-grid">
        <div className="stack">
          <div className="panel card-body">
            <h2 className="h3">About</h2>
            <p className="muted">{liveTeacher.bio}</p>
            <div className="tags">
              {liveTeacher.specialties.map((s) => (
                <span key={s} className="tag">{s}</span>
              ))}
            </div>
            <p className="muted small m0" style={{ marginTop: 10 }}>
              <strong>Teaching availability:</strong> {liveTeacher.availability.join(", ")}
            </p>
          </div>

          <div>
            <h2 className="h3">Open batches</h2>
            {myBatches.length ? (
              <div className="grid grid-2">
                {myBatches.map((b) => (
                  <BatchCard key={b.id} batch={b} onBook={setBooking} />
                ))}
              </div>
            ) : (
              <div className="empty panel">No open batches right now.</div>
            )}
          </div>

          <div className="panel card-body stack">
            <h2 className="h3 m0">Student reviews ({count})</h2>
            <div className="reviews">
              {reviews.map((r, idx) => (
                <div key={r.id || `${r.name}-${idx}`} className="review">
                  <div className="row-between">
                    <strong>{r.name}</strong>
                    <span className="rating-text">{r.stars} / 5</span>
                  </div>
                  <p className="muted small">{r.text}</p>
                </div>
              ))}
            </div>
            <ReviewForm teacherId={teacher.id} />
          </div>
        </div>

        <aside className="panel card-body side">
          <div className="muted small">Per session</div>
          <div className="big-num">{formatINR(liveTeacher.price)}</div>
          <ul className="facts">
            <li><span>Students taught</span><strong>{liveTeacher.students}+</strong></li>
            <li><span>Experience</span><strong>{liveTeacher.experience} yrs</strong></li>
            <li><span>Availability</span><strong>{liveTeacher.availability.join(", ")}</strong></li>
            <li><span>Batches</span><strong>{myBatches.length}</strong></li>
            <li><span>Languages</span><strong>{liveTeacher.languages.length}</strong></li>
          </ul>
          {myBatches[0] && (
            <button className="btn btn-primary btn-block" onClick={() => setBooking(myBatches[0])}>
              Book a batch
            </button>
          )}
        </aside>
      </section>

      {booking && <BookingModal batch={booking} onClose={() => setBooking(null)} />}
    </>
  );
}
