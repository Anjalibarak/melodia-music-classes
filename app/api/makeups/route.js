import { NextResponse } from "next/server";
import { readDb, updateDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ makeups: db.makeups || [] });
}

export async function POST(req) {
  try {
    const { bookingId, batchId, student, sessionDate, reason } = await req.json();
    if (!bookingId || !batchId || !student || !sessionDate) {
      return NextResponse.json({ error: "Missing make-up request fields." }, { status: 400 });
    }

    const outcome = await updateDb((db) => {
      const exists = db.makeups.some(
        (m) => m.bookingId === bookingId && m.sessionDate === sessionDate
      );
      if (exists) {
        return { httpStatus: 400, error: "A make-up request already exists for this session." };
      }
      const makeup = {
        id: "MK-" + (db.makeups.length + 1),
        bookingId,
        batchId,
        student,
        sessionDate,
        reason: String(reason || "").trim() || "Missed regular session",
        status: "Pending",
        requestedOn: new Date().toISOString().slice(0, 10),
      };
      db.makeups.unshift(makeup);
      return { httpStatus: 201, makeup };
    });

    if (outcome.error) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.httpStatus });
    }
    return NextResponse.json({ makeup: outcome.makeup }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: "Failed to create make-up request.", detail: err.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const { id, status } = await req.json();
    if (!id || (status !== "Approved" && status !== "Rejected")) {
      return NextResponse.json({ error: "Invalid make-up request update." }, { status: 400 });
    }

    await updateDb((db) => {
      db.makeups = db.makeups.map((m) => (m.id === id ? { ...m, status } : m));
    });

    return NextResponse.json({ ok: true, id, status });
  } catch (err) {
    return NextResponse.json({ error: "Failed to update make-up request.", detail: err.message }, { status: 500 });
  }
}
