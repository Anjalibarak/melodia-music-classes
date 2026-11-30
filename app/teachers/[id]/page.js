"use client";

import { use, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import BatchCard from "@/components/BatchCard";
import BookingModal from "@/components/BookingModal";
import { getTeacher, batches, formatINR } from "@/lib/data";

const reviews = [
  { name: "Neha", text: "Patient and super clear. My daughter looks forward to every class!", stars: 5 },
  { name: "Vikram", text: "Structured lessons and great feedback after every session.", stars: 5 },
  { name: "Riya", text: "I went from zero to playing full songs in two months.", stars: 4 },
];

export default function TeacherProfile({ params }) {
  const { id } = use(params);
  const t = getTeacher(id);
  const [booking, setBooking] = useState(null);
  if (!t) notFound();
  const myBatches = batches.filter((b) => b.teacherId === t.id);

  return (
    <>
      <section className="profile-hero" style={{ background: t.gradient }}>
        <div className="container profile-inner">
          <Link href="/teachers" className="back">← All teachers</Link>
          <div className="profile-main">
            <div className="profile-avatar">{t.emoji}</div>
            <div>
              <span className="pill pill-light">{t.instrument} teacher</span>
              <h1>{t.name}</h1>
              <p className="profile-sub">★ {t.rating.toFixed(1)} ({t.reviews} reviews) · {t.experience} years · {t.languages.join(", ")}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="container section-sm profile-grid">
        <div className="stack">
          <div className="card card-body">
            <h2 className="h3">About</h2>
            <p className="muted">{t.bio}</p>
            <div className="tags">{t.specialties.map((s) => <span key={s} className="tag">{s}</span>)}</div>
          </div>

          <div>
            <h2 className="h3">Open batches</h2>
            {myBatches.length ? (
              <div className="grid grid-2">
                {myBatches.map((b) => <BatchCard key={b.id} batch={b} onBook={setBooking} />)}
              </div>
            ) : <div className="empty card">No open batches right now.</div>}
          </div>

          <div className="card card-body">
            <h2 className="h3">Student reviews</h2>
            <div className="reviews">
              {reviews.map((r) => (
                <div key={r.name} className="review">
                  <div className="row-between"><strong>{r.name}</strong><span className="rating">{"★".repeat(r.stars)}</span></div>
                  <p className="muted small">{r.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="card card-body side">
          <div className="muted small">Per session</div>
          <div className="big-num">{formatINR(t.price)}</div>
          <ul className="facts">
            <li><span>Students taught</span><strong>{t.students}+</strong></li>
            <li><span>Experience</span><strong>{t.experience} yrs</strong></li>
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
