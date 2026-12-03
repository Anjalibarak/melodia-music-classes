"use client";

import Link from "next/link";
import { useState } from "react";
import TeacherRow from "@/components/TeacherRow";
import BookingModal from "@/components/BookingModal";
import { useStore } from "@/components/StoreProvider";
import { instruments, formatDate, formatINR } from "@/lib/data";

export default function Home() {
  const { seatsTaken, teachers, batches, dbError } = useStore();
  const [booking, setBooking] = useState(null);

  const today = new Date().toISOString().slice(0, 10);
  const upcomingBatches = [...batches]
    .filter((b) => b.start >= today)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 3);

  const openSeats = batches.reduce(
    (sum, b) => sum + Math.max(0, b.seats - seatsTaken(b.id)),
    0
  );

  return (
    <>
      <section className="hero-plain">
        <div className="container">
          {dbError && (
            <div className="warn-banner small" style={{ marginBottom: 14 }}>
              Backend note: {dbError}
            </div>
          )}
          <h1>Melodia music classes</h1>
          <p className="lead">
            Small-group instrument batches with fixed weekly schedules, attendance tracking and fee management.
          </p>
          <div className="row-gap">
            <Link href="/batches" className="btn btn-primary">Explore batches</Link>
            <Link href="/teachers" className="btn btn-outline">Browse teachers</Link>
          </div>
          <div className="hero-counts">
            <span><strong>{teachers.length}</strong> teachers</span>
            <span><strong>{batches.length}</strong> batches</span>
            <span><strong>{instruments.length - 1}</strong> instruments</span>
            <span><strong>{openSeats}</strong> open seats</span>
          </div>
        </div>
      </section>

      <section className="container section-block">
        <div className="row-between wrap section-head-sm">
          <div>
            <h2>Upcoming batches</h2>
            <p className="muted small m0">Next three batches sorted by start date.</p>
          </div>
          <Link href="/batches" className="link">Full timetable →</Link>
        </div>
        <div className="panel table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Batch</th>
                <th>Teacher</th>
                <th>Schedule</th>
                <th>Starts</th>
                <th>Seats left</th>
                <th>Fee</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {upcomingBatches.map((b) => {
                const t = teachers.find((item) => item.id === b.teacherId) || { name: "", instrument: "" };
                const left = Math.max(0, b.seats - seatsTaken(b.id));
                const full = left <= 0;
                return (
                  <tr key={b.id}>
                    <td>
                      <strong>{b.title}</strong>
                      <div className="muted small">{b.level} · {b.mode}</div>
                    </td>
                    <td>{t.name} ({t.instrument})</td>
                    <td>{b.days} · {b.time}</td>
                    <td className="nowrap">{formatDate(b.start)}</td>
                    <td className="nowrap">
                      <span className={full ? "text-danger" : "text-ok"}>
                        {full ? "Full" : `${left}/${b.seats}`}
                      </span>
                    </td>
                    <td className="nowrap"><strong>{formatINR(b.fee)}</strong></td>
                    <td className="nowrap">
                      <button className="btn btn-primary btn-xs" onClick={() => setBooking(b)}>
                        {full ? "Join waitlist" : "Book batch"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="container section-block">
        <div className="row-between wrap section-head-sm">
          <div>
            <h2>Music teachers</h2>
            <p className="muted small m0">Click any teacher to view their profile, reviews and batches.</p>
          </div>
          <Link href="/teachers" className="link">All teachers →</Link>
        </div>
        <div className="panel teacher-list">
          {teachers.map((t) => (
            <TeacherRow key={t.id} t={t} />
          ))}
        </div>
      </section>

      {booking && <BookingModal batch={booking} onClose={() => setBooking(null)} />}
    </>
  );
}
