"use client";

import { useMemo, useState } from "react";
import BatchCard from "@/components/BatchCard";
import BookingModal from "@/components/BookingModal";
import { batches, getTeacher, instruments } from "@/lib/data";

const levels = ["All", "Beginner", "Intermediate", "Advanced"];
const modes = ["All", "Online", "Studio"];

export default function BatchesPage() {
  const [instrument, setInstrument] = useState("All");
  const [level, setLevel] = useState("All");
  const [mode, setMode] = useState("All");
  const [booking, setBooking] = useState(null);

  const list = useMemo(
    () =>
      batches.filter((b) => {
        const t = getTeacher(b.teacherId);
        return (instrument === "All" || t.instrument === instrument) && (level === "All" || b.level === level) && (mode === "All" || b.mode === mode);
      }),
    [instrument, level, mode]
  );

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow light">Batch booking</span>
          <h1>Find a batch that fits your week</h1>
          <p>Small groups, fixed schedules, live seat availability.</p>
        </div>
      </section>
      <section className="container section-sm">
        <div className="filters card">
          <Filter label="Instrument" options={instruments} value={instrument} onChange={setInstrument} />
          <Filter label="Level" options={levels} value={level} onChange={setLevel} />
          <Filter label="Mode" options={modes} value={mode} onChange={setMode} />
        </div>
        <p className="muted small">{list.length} batch{list.length === 1 ? "" : "es"} found</p>
        {list.length ? (
          <div className="grid grid-3">
            {list.map((b) => <BatchCard key={b.id} batch={b} onBook={setBooking} />)}
          </div>
        ) : (
          <div className="empty card">No batches match these filters.</div>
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
