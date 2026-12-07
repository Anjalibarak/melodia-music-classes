import { NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth";
import { readDb, updateDb } from "@/lib/db";

export const dynamic = "force-dynamic";

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function GET(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const db = await readDb();
  const all = db.attendance || {};

  if (session.role === "admin") {
    return NextResponse.json({ attendance: all });
  }

  let allowedIds;
  if (session.role === "student") {
    const email = session.email.toLowerCase();
    allowedIds = new Set(
      db.bookings.filter((b) => b.email.trim().toLowerCase() === email).map((b) => b.id)
    );
  } else {
    const myBatchIds = new Set(
      db.batches.filter((b) => b.teacherId === session.teacherId).map((b) => b.id)
    );
    allowedIds = new Set(
      db.bookings.filter((b) => myBatchIds.has(b.batchId)).map((b) => b.id)
    );
  }

  const filtered = {};
  for (const [bookingId, map] of Object.entries(all)) {
    if (allowedIds.has(bookingId)) filtered[bookingId] = map;
  }
  return NextResponse.json({ attendance: filtered });
}

export async function POST(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "teacher" && session.role !== "admin") {
    return NextResponse.json({ error: "Only teachers or admin can mark attendance." }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const { bookingId, date, value } = body;
  if (!bookingId || !/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) {
    return NextResponse.json({ error: "Valid bookingId and YYYY-MM-DD date are required." }, { status: 400 });
  }
  if (date > todayISO()) {
    return NextResponse.json({ error: "Cannot mark attendance for future dates." }, { status: 400 });
  }
  if (value !== null && value !== undefined && value !== "present" && value !== "absent") {
    return NextResponse.json({ error: "Attendance value must be 'present', 'absent', or null." }, { status: 400 });
  }

  const outcome = await updateDb((db) => {
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) return { httpStatus: 404, error: "Booking not found." };

    const batch = db.batches.find((b) => b.id === booking.batchId);
    if (session.role === "teacher" && batch?.teacherId !== session.teacherId) {
      return { httpStatus: 403, error: "You can only mark attendance for your own batches." };
    }

    if (!db.attendance[bookingId]) db.attendance[bookingId] = {};
    if (!value) delete db.attendance[bookingId][date];
    else db.attendance[bookingId][date] = value;
    return { httpStatus: 200 };
  });

  if (outcome.error) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.httpStatus });
  }
  return NextResponse.json({ ok: true, bookingId, date, value: value || null });
}
