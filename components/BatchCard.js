"use client";

import Link from "next/link";
import { getInitials, formatINR, formatDate } from "@/lib/data";
import { useStore } from "./StoreProvider";

export default function BatchCard({ batch, onBook }) {
  const { seatsTaken, teachers } = useStore();
  const t = teachers.find((item) => item.id === batch.teacherId) || { id: batch.teacherId, name: "", instrument: "" };
  const taken = Math.min(seatsTaken(batch.id), batch.seats);
  const left = batch.seats - taken;
  const full = left <= 0;
  const pct = Math.round((taken / batch.seats) * 100);

  return (
    <div className="panel batch-card">
      <div className="card-body">
        <div className="row-between">
          <span className={`badge level-${batch.level.toLowerCase()}`}>{batch.level}</span>
          <span className="badge badge-soft">{batch.mode}</span>
        </div>
        <h3 className="batch-title">{batch.title}</h3>
        <Link href={`/teachers/${t.id}`} className="batch-teacher">
          <span className="avatar-circle sm" style={{ background: t.color || "var(--accent)" }}>
            {getInitials(t.name)}
          </span>
          <span>
            <strong>{t.name}</strong>
            <span className="muted small block">{t.instrument}</span>
          </span>
        </Link>
        <ul className="batch-meta">
          <li>Days: <strong>{batch.days}</strong></li>
          <li>Time: <strong>{batch.time}</strong></li>
          <li>Length: <strong>{batch.sessions} sessions</strong></li>
          <li>Starts: <strong>{formatDate(batch.start)}</strong></li>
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
          <button className="btn btn-primary btn-sm" onClick={() => onBook(batch)}>
            {full ? "Join waitlist" : "Book batch"}
          </button>
        </div>
      </div>
    </div>
  );
}
