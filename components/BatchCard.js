"use client";

import Link from "next/link";
import { getTeacher, formatINR, formatDate } from "@/lib/data";
import { useStore } from "./StoreProvider";

export default function BatchCard({ batch, onBook }) {
  const { seatsTaken } = useStore();
  const t = getTeacher(batch.teacherId);
  const taken = Math.min(seatsTaken(batch.id), batch.seats);
  const left = batch.seats - taken;
  const full = left <= 0;
  const pct = Math.round((taken / batch.seats) * 100);

  return (
    <div className="card batch-card">
      <div className="card-body">
        <div className="row-between">
          <span className={`pill level-${batch.level.toLowerCase()}`}>{batch.level}</span>
          <span className="pill pill-soft">{batch.mode}</span>
        </div>
        <h3 className="batch-title">{batch.title}</h3>
        <Link href={`/teachers/${t.id}`} className="batch-teacher">
          <span className="avatar" style={{ background: t.gradient }}>{t.emoji}</span>
          <span>
            <strong>{t.name}</strong>
            <span className="muted small block">{t.instrument}</span>
          </span>
        </Link>
        <ul className="batch-meta">
          <li><span>📅</span> {batch.days}</li>
          <li><span>⏰</span> {batch.time}</li>
          <li><span>🎵</span> {batch.sessions} sessions</li>
          <li><span>🚀</span> Starts {formatDate(batch.start)}</li>
        </ul>
        <div className="seats">
          <div className="row-between small">
            <span className="muted">{taken}/{batch.seats} seats booked</span>
            <span className={full ? "text-danger" : left <= 2 ? "text-warn" : "text-ok"}>
              {full ? "Batch full" : `${left} left`}
            </span>
          </div>
          <div className="progress"><div style={{ width: pct + "%" }} /></div>
        </div>
        <div className="row-between card-foot">
          <span><strong className="price">{formatINR(batch.fee)}</strong><span className="muted small"> total</span></span>
          <button className="btn btn-primary btn-sm" disabled={full} onClick={() => onBook(batch)}>
            {full ? "Join waitlist" : "Book batch"}
          </button>
        </div>
      </div>
    </div>
  );
}
