"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import TeacherRow from "@/components/TeacherRow";
import CompareBar from "@/components/CompareBar";
import { useStore } from "@/components/StoreProvider";
import { teachers, instruments, getTeacherStats } from "@/lib/data";

function TeachersInner() {
  const params = useSearchParams();
  const { reviews, favorites } = useStore();
  const [instrument, setInstrument] = useState(params.get("instrument") || "All");
  const [savedOnly, setSavedOnly] = useState(false);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("rating");
  const [compareIds, setCompareIds] = useState([]);

  const ratingOf = (t) => {
    const extra = (reviews || []).filter((r) => r.teacherId === t.id);
    return getTeacherStats(t, extra).rating;
  };

  const list = useMemo(() => {
    const l = teachers.filter(
      (t) =>
        (instrument === "All" || t.instrument === instrument) &&
        (!savedOnly || (favorites || []).includes(t.id)) &&
        (t.name + t.instrument + t.specialties.join(" ")).toLowerCase().includes(q.toLowerCase())
    );
    const sorters = {
      rating: (a, b) => ratingOf(b) - ratingOf(a),
      priceLow: (a, b) => a.price - b.price,
      experience: (a, b) => b.experience - a.experience,
    };
    return [...l].sort(sorters[sort]);
  }, [instrument, savedOnly, favorites, q, sort, reviews]);

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  return (
    <>
      <section className="page-head">
        <div className="container">
          <h1>Music teachers</h1>
          <p>Browse teachers, save favourites, or select up to 3 teachers to compare.</p>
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
          <button
            className={`chip ${savedOnly ? "on" : ""}`}
            onClick={() => setSavedOnly((v) => !v)}
          >
            Saved ({(favorites || []).length})
          </button>
        </div>
        {list.length ? (
          <div className="panel teacher-list">
            {list.map((t) => (
              <TeacherRow
                key={t.id}
                t={t}
                selected={compareIds.includes(t.id)}
                compareDisabled={compareIds.length >= 3}
                onToggleCompare={toggleCompare}
              />
            ))}
          </div>
        ) : (
          <div className="empty panel">No teachers match your search.</div>
        )}
        <CompareBar selectedIds={compareIds} onClear={() => setCompareIds([])} />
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
