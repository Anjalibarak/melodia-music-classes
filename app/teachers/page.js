"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import TeacherRow from "@/components/TeacherRow";
import { teachers, instruments, getTeacherStats } from "@/lib/data";

function TeachersInner() {
  const params = useSearchParams();
  const [instrument, setInstrument] = useState(params.get("instrument") || "All");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("rating");

  const list = useMemo(() => {
    const l = teachers.filter(
      (t) =>
        (instrument === "All" || t.instrument === instrument) &&
        (t.name + t.instrument + t.specialties.join(" ")).toLowerCase().includes(q.toLowerCase())
    );
    const sorters = {
      rating: (a, b) => getTeacherStats(b).rating - getTeacherStats(a).rating,
      priceLow: (a, b) => a.price - b.price,
      experience: (a, b) => b.experience - a.experience,
    };
    return [...l].sort(sorters[sort]);
  }, [instrument, q, sort]);

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Music teachers</h1>
          <p>Browse teachers by instrument, fee per session and student rating.</p>
        </div>
      </section>
      <section className="container section-sm">
        <div className="toolbar panel">
          <input className="search" placeholder="Search by name, instrument or style…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="rating">Top rated</option>
            <option value="priceLow">Price: low to high</option>
            <option value="experience">Most experienced</option>
          </select>
        </div>
        <div className="chips">
          {instruments.map((i) => (
            <button key={i} className={`chip ${instrument === i ? "on" : ""}`} onClick={() => setInstrument(i)}>{i}</button>
          ))}
        </div>
        {list.length ? (
          <div className="panel teacher-list">
            {list.map((t) => <TeacherRow key={t.id} t={t} />)}
          </div>
        ) : (
          <div className="empty panel">No teachers match your search.</div>
        )}
      </section>
    </>
  );
}

export default function TeachersPage() {
  return (
    <Suspense>
      <TeachersInner />
    </Suspense>
  );
}
