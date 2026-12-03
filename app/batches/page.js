"use client";

import { useMemo, useState } from "react";
import BatchTable from "@/components/BatchTable";
import BookingModal from "@/components/BookingModal";
import { useStore } from "@/components/StoreProvider";
import { instruments } from "@/lib/data";

const levels = ["All", "Beginner", "Intermediate", "Advanced"];
const modes = ["All", "Online", "Studio"];

export default function BatchesPage() {
  const { batches, teachers } = useStore();
  const [instrument, setInstrument] = useState("All");
  const [level, setLevel] = useState("All");
  const [mode, setMode] = useState("All");
  const [booking, setBooking] = useState(null);

  const list = useMemo(
    () =>
      batches.filter((b) => {
        const t = teachers.find((item) => item.id === b.teacherId);
        return (instrument === "All" || t?.instrument === instrument) && (level === "All" || b.level === level) && (mode === "All" || b.mode === mode);
      }),
    [batches, teachers, instrument, level, mode]
  );

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Weekly batch timetable</h1>
          <p>Batches grouped by weekday with live seat counts.</p>
        </div>
      </section>
      <section className="container section-sm">
        <div className="filters panel">
          <Filter label="Instrument" options={instruments} value={instrument} onChange={setInstrument} />
          <Filter label="Level" options={levels} value={level} onChange={setLevel} />
          <Filter label="Mode" options={modes} value={mode} onChange={setMode} />
        </div>
        <p className="muted small m0">{list.length} batch{list.length === 1 ? "" : "es"} found</p>
        <BatchTable batches={list} onBook={setBooking} />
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
