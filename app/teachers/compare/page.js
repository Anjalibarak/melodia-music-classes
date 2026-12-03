"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/components/StoreProvider";
import { teachers, batches, formatINR, getTeacherStats } from "@/lib/data";

function CompareInner() {
  const params = useSearchParams();
  const { reviews } = useStore();
  const ids = (params.get("ids") || "").split(",").filter(Boolean).slice(0, 3);
  const selected = ids.map((id) => teachers.find((t) => t.id === id)).filter(Boolean);

  if (selected.length === 0) {
    return (
      <section className="container section-sm">
        <div className="empty panel">
          No teachers selected to compare. <Link href="/teachers" className="link">Pick up to 3 teachers →</Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="page-head">
        <div className="container">
          <Link href="/teachers" className="back">← Back to teachers</Link>
          <h1>Compare teachers</h1>
          <p>Side-by-side view of instrument, experience, rating, fee, languages and batches.</p>
        </div>
      </section>
      <section className="container section-sm">
        <div className="panel table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Field</th>
                {selected.map((t) => (
                  <th key={t.id}>
                    <Link href={`/teachers/${t.id}`} className="link">{t.name}</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Instrument</strong></td>
                {selected.map((t) => <td key={t.id}>{t.instrument}</td>)}
              </tr>
              <tr>
                <td><strong>Experience</strong></td>
                {selected.map((t) => <td key={t.id}>{t.experience} years</td>)}
              </tr>
              <tr>
                <td><strong>Rating</strong></td>
                {selected.map((t) => {
                  const extra = (reviews || []).filter((r) => r.teacherId === t.id);
                  const { rating, count } = getTeacherStats(t, extra);
                  return <td key={t.id}>{rating.toFixed(1)} / 5 ({count} reviews)</td>;
                })}
              </tr>
              <tr>
                <td><strong>Price / session</strong></td>
                {selected.map((t) => <td key={t.id}><strong>{formatINR(t.price)}</strong></td>)}
              </tr>
              <tr>
                <td><strong>Languages</strong></td>
                {selected.map((t) => <td key={t.id}>{t.languages.join(", ")}</td>)}
              </tr>
              <tr>
                <td><strong>Availability</strong></td>
                {selected.map((t) => <td key={t.id}>{t.availability.join(", ")}</td>)}
              </tr>
              <tr>
                <td><strong>Batches</strong></td>
                {selected.map((t) => {
                  const list = batches.filter((b) => b.teacherId === t.id);
                  return (
                    <td key={t.id}>
                      {list.map((b) => (
                        <div key={b.id} className="small">
                          <strong>{b.title}</strong> ({b.days}, {b.time})
                        </div>
                      ))}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export default function ComparePage() {
  return (
    <Suspense>
      <CompareInner />
    </Suspense>
  );
}
