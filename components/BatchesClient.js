"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import BatchTable from "@/components/BatchTable";
import BookingModal from "@/components/BookingModal";
import { useStore } from "@/components/StoreProvider";
import { formatINR, instruments } from "@/lib/data";

const levels = ["All", "Beginner", "Intermediate", "Advanced"];
const modes = ["All", "Online", "Studio"];
const weekDays = [
  { short: "Mon", label: "Monday" },
  { short: "Tue", label: "Tuesday" },
  { short: "Wed", label: "Wednesday" },
  { short: "Thu", label: "Thursday" },
  { short: "Fri", label: "Friday" },
  { short: "Sat", label: "Saturday" },
  { short: "Sun", label: "Sunday" },
];

// Client Component: filters server-loaded batches and renders Weekly Calendar or Table view.
export default function BatchesClient({ initialBatches, initialTeachers }) {
  const { batches: storeBatches, teachers: storeTeachers, bookings, seatsTaken, user } = useStore();
  const batches = storeBatches?.length ? storeBatches : initialBatches;
  const teachers = storeTeachers?.length ? storeTeachers : initialTeachers;

  const [instrument, setInstrument] = useState("All");
  const [level, setLevel] = useState("All");
  const [mode, setMode] = useState("All");
  const [view, setView] = useState("calendar"); // "calendar" | "table"
  const [booking, setBooking] = useState(null);

  const bookedBatchIds = useMemo(() => {
    if (user?.role !== "student") return new Set();
    return new Set(
      bookings
        .filter((b) => b.status !== "Cancelled" && b.status !== "Refunded")
        .map((b) => b.batchId)
    );
  }, [bookings, user]);

  const list = useMemo(
    () =>
      batches.filter((b) => {
        const t = teachers.find((item) => item.id === b.teacherId);
        return (
          (instrument === "All" || t?.instrument === instrument) &&
          (level === "All" || b.level === level) &&
          (mode === "All" || b.mode === mode)
        );
      }),
    [batches, teachers, instrument, level, mode]
  );

  return (
    <>
      <section className="container section-sm">
        <div className="filters panel">
          <Filter label="Instrument" options={instruments} value={instrument} onChange={setInstrument} />
          <Filter label="Level" options={levels} value={level} onChange={setLevel} />
          <Filter label="Mode" options={modes} value={mode} onChange={setMode} />
        </div>

        <div className="row-between wrap">
          <p className="muted small m0">
            {list.length} batch{list.length === 1 ? "" : "es"} found
            {bookedBatchIds.size > 0 ? " · Your booked batches are highlighted" : ""}
          </p>
          <div className="chips m0">
            <button
              type="button"
              className={`chip ${view === "calendar" ? "on" : ""}`}
              onClick={() => setView("calendar")}
            >
              Weekly calendar
            </button>
            <button
              type="button"
              className={`chip ${view === "table" ? "on" : ""}`}
              onClick={() => setView("table")}
            >
              Timetable list
            </button>
          </div>
        </div>

        {view === "calendar" ? (
          <div className="cal-wrap">
            <div className="cal-grid">
              {weekDays.map((day) => {
                const items = list.filter((b) =>
                  b.days.split("·").map((d) => d.trim()).includes(day.short)
                );
                return (
                  <div key={day.short} className="cal-col panel">
                    <div className="cal-head">
                      <strong>{day.short}</strong>
                      <span className="muted small">{items.length}</span>
                    </div>
                    <div className="cal-body">
                      {items.length === 0 ? (
                        <div className="muted small">No classes</div>
                      ) : (
                        items.map((b) => {
                          const t = teachers.find((item) => item.id === b.teacherId);
                          const taken = Math.min(seatsTaken(b.id), b.seats);
                          const left = Math.max(0, b.seats - taken);
                          const full = left <= 0;
                          const isMine = bookedBatchIds.has(b.id);
                          return (
                            <div key={`${day.short}-${b.id}`} className={`cal-slot ${isMine ? "booked" : ""}`}>
                              <div className="row-between">
                                <span className="small muted">{b.time}</span>
                                {isMine && <span className="pill pill-ok">Booked</span>}
                              </div>
                              <strong className="cal-title">{b.title}</strong>
                              <div className="small muted">
                                <Link href={`/teachers/${b.teacherId}`} className="link">{t?.name}</Link> · {b.mode}
                              </div>
                              <div className="row-between" style={{ marginTop: 6 }}>
                                <span className="small"><strong>{formatINR(b.fee)}</strong></span>
                                {!isMine && (
                                  <button className="btn btn-primary btn-xs" onClick={() => setBooking(b)}>
                                    {full ? "Waitlist" : "Book"}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <BatchTable batches={list} onBook={setBooking} />
        )}
      </section>
      {booking && <BookingModal batch={booking} onClose={() => setBooking(null)} />}
    </>
  );
}

function Filter({ label, options, value, onChange }) {
  return (
    <label className="filter">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
}
