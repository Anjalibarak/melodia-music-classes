"use client";

import Link from "next/link";
import { useStore } from "./StoreProvider";

// Sticky bar shown on /teachers when 1-3 teachers are checked for comparison.
export default function CompareBar({ selectedIds, onClear }) {
  const { teachers } = useStore();
  if (!selectedIds.length) return null;
  const names = selectedIds
    .map((id) => teachers.find((t) => t.id === id)?.name)
    .filter(Boolean)
    .join(", ");

  return (
    <div className="compare-bar panel">
      <div>
        <strong>Compare ({selectedIds.length}/3):</strong>{" "}
        <span className="muted small">{names}</span>
      </div>
      <div className="row-gap">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClear}>Clear</button>
        <Link href={`/teachers/compare?ids=${selectedIds.join(",")}`} className="btn btn-primary btn-sm">
          Compare teachers
        </Link>
      </div>
    </div>
  );
}
