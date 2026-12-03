"use client";

import Link from "next/link";
import { formatDate, formatINR } from "@/lib/data";
import { useStore } from "./StoreProvider";

const dayOrder = [
  { short: "Mon", label: "Monday" },
  { short: "Tue", label: "Tuesday" },
  { short: "Wed", label: "Wednesday" },
  { short: "Thu", label: "Thursday" },
  { short: "Fri", label: "Friday" },
  { short: "Sat", label: "Saturday" },
  { short: "Sun", label: "Sunday" },
];

// Timetable view grouped by day of the week for the Batches page.
export default function BatchTable({ batches, onBook }) {
  const { seatsTaken, teachers } = useStore();

  const groups = dayOrder
    .map((day) => ({
      ...day,
      items: batches.filter((b) =>
        b.days.split("·").map((d) => d.trim()).includes(day.short)
      ),
    }))
    .filter((g) => g.items.length > 0);

  if (groups.length === 0) {
    return <div className="empty panel">No batches match these filters.</div>;
  }

  return (
    <div className="stack">
      {groups.map((group) => (
        <div key={group.short} className="panel">
          <div className="day-head">
            <h2 className="h3 m0">{group.label}</h2>
            <span className="muted small">{group.items.length} batch{group.items.length === 1 ? "" : "es"}</span>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Batch</th>
                  <th>Teacher</th>
                  <th>Mode</th>
                  <th>Starts</th>
                  <th>Seats</th>
                  <th>Fee</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {group.items.map((b) => {
                  const t = teachers.find((item) => item.id === b.teacherId) || { id: b.teacherId, name: "", instrument: "" };
                  const taken = Math.min(seatsTaken(b.id), b.seats);
                  const left = b.seats - taken;
                  const full = left <= 0;
                  return (
                    <tr key={`${group.short}-${b.id}`}>
                      <td className="nowrap">
                        <strong>{b.time}</strong>
                        <div className="muted small">{b.days}</div>
                      </td>
                      <td>
                        <strong>{b.title}</strong>
                        <div className="muted small">{b.level} · {b.sessions} sessions</div>
                      </td>
                      <td>
                        <Link href={`/teachers/${t.id}`} className="link">{t.name}</Link>
                        <div className="muted small">{t.instrument}</div>
                      </td>
                      <td>{b.mode}</td>
                      <td className="nowrap">{formatDate(b.start)}</td>
                      <td className="nowrap">
                        <span className={full ? "text-danger" : left <= 2 ? "text-warn" : "text-ok"}>
                          {full ? "Full" : `${left} of ${b.seats} left`}
                        </span>
                      </td>
                      <td className="nowrap"><strong>{formatINR(b.fee)}</strong></td>
                      <td className="nowrap">
                        <button className="btn btn-primary btn-xs" onClick={() => onBook(b)}>
                          {full ? "Join waitlist" : "Book batch"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
