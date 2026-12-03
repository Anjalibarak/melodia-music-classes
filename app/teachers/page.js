"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import TeacherCard from "@/components/TeacherCard";
import { teachers, instruments, getTeacherStats } from "@/lib/data";

function TeachersInner() {
  const params = useSearchParams();
  const [instrument, setInstrument] = useState(params.get("instrument") || "All");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("rating");

  const list = useMemo(() => {
    let l = teachers.filter(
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
          <span className="eyebrow light">Teacher profiles</span>
          <h1>Meet our music teachers</h1>
          <p>Hand-picked, experienced and loved by students.</p>
        </div>
      </section>
      <section className="container section-sm">
        <div className="toolbar card">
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
          <div className="grid grid-3">
            {list.map((t) => <TeacherCard key={t.id} t={t} />)}
          </div>
        ) : (
          <div className="empty card">No teachers match your search.</div>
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
