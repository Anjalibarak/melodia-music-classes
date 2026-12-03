// Parse "Mon · Wed" into ["Mon", "Wed"].
function parseDays(daysStr = "") {
  return daysStr
    .split("·")
    .map((d) => d.trim())
    .filter(Boolean);
}

// Convert "5:00 – 6:00 PM" or "10:00 – 11:30 AM" into [startMin, endMin].
function parseTimeRange(timeStr = "") {
  const parts = timeStr.split(/–|-/).map((s) => s.trim());
  if (parts.length < 2) return [0, 0];

  const endPeriod = /PM/i.test(parts[1]) ? "PM" : "AM";
  const toMinutes = (part, fallbackPeriod) => {
    const period = /PM/i.test(part) ? "PM" : /AM/i.test(part) ? "AM" : fallbackPeriod;
    const clean = part.replace(/AM|PM/gi, "").trim();
    const [hRaw, mRaw] = clean.split(":").map(Number);
    let h = hRaw || 0;
    const m = mRaw || 0;
    if (period === "PM" && h !== 12) h += 12;
    if (period === "AM" && h === 12) h = 0;
    return h * 60 + m;
  };

  let start = toMinutes(parts[0], endPeriod);
  const end = toMinutes(parts[1], endPeriod);
  // Handle ranges like "11:00 – 1:00 PM" where start is AM even though only PM was written at the end.
  if (start >= end && !/AM|PM/i.test(parts[0])) {
    start -= 12 * 60;
  }
  return [start, end];
}

// Two batches clash if they share at least one weekday AND their times overlap.
export function batchesClash(a, b) {
  if (!a || !b) return false;
  const daysA = parseDays(a.days);
  const daysB = parseDays(b.days);
  const dayOverlap = daysA.some((d) => daysB.includes(d));
  if (!dayOverlap) return false;

  const [startA, endA] = parseTimeRange(a.time);
  const [startB, endB] = parseTimeRange(b.time);
  return startA < endB && startB < endA;
}
