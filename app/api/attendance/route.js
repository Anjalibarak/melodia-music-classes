import { NextResponse } from "next/server";
import { readDb, updateDb } from "@/lib/db";

export const dynamic = "force-dynamic";

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ attendance: db.attendance || {} });
}

export async function POST(req) {
  try {
    const { bookingId, date, value } = await req.json();
    if (!bookingId || !date) {
      return NextResponse.json({ error: "Booking ID and session date are required." }, { status: 400 });
    }
    if (date > todayISO()) {
      return NextResponse.json({ error: "Cannot mark attendance for future dates." }, { status: 400 });
    }
    if (value !== null && value !== undefined && value !== "present" && value !== "absent") {
      return NextResponse.json({ error: "Invalid attendance status." }, { status: 400 });
    }

    await updateDb((db) => {
      if (!db.attendance[bookingId]) db.attendance[bookingId] = {};
      if (!value) delete db.attendance[bookingId][date];
      else db.attendance[bookingId][date] = value;
    });

    return NextResponse.json({ ok: true, bookingId, date, value: value || null });
  } catch (err) {
    return NextResponse.json({ error: "Failed to save attendance.", detail: err.message }, { status: 500 });
  }
}
