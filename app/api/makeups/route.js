import { NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth";
import { readDb, updateDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const db = await readDb();
  let list = db.makeups || [];

  if (session.role === "student") {
    const email = session.email.toLowerCase();
    const myIds = new Set(
      db.bookings.filter((b) => b.email.trim().toLowerCase() === email).map((b) => b.id)
    );
    list = list.filter((m) => myIds.has(m.bookingId));
  } else if (session.role === "teacher") {
    const myBatchIds = new Set(
      db.batches.filter((b) => b.teacherId === session.teacherId).map((b) => b.id)
    );
    list = list.filter((m) => myBatchIds.has(m.batchId));
  }

  return NextResponse.json({ makeups: list });
}

export async function POST(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "student") {
    return NextResponse.json({ error: "Only students can request make-up classes." }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const { bookingId, batchId, sessionDate, reason } = body;
  if (!bookingId || !batchId || !/^\d{4}-\d{2}-\d{2}$/.test(String(sessionDate || ""))) {
    return NextResponse.json({ error: "Valid bookingId, batchId, and YYYY-MM-DD sessionDate are required." }, { status: 400 });
  }

  const outcome = await updateDb((db) => {
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) return { httpStatus: 404, error: "Booking not found." };
    if (booking.email.trim().toLowerCase() !== session.email.toLowerCase()) {
      return { httpStatus: 403, error: "You can only request make-ups for your own bookings." };
    }
    if (db.attendance?.[bookingId]?.[sessionDate] !== "absent") {
      return { httpStatus: 400, error: "Make-up classes can only be requested for absent sessions." };
    }

    const exists = db.makeups.some(
      (m) => m.bookingId === bookingId && m.sessionDate === sessionDate
    );
    if (exists) {
      return { httpStatus: 409, error: "A make-up request already exists for this session." };
    }

    const makeup = {
      id: "MK-" + crypto.randomUUID().slice(0, 8),
      bookingId,
      batchId,
      student: booking.student,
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
}

export async function PATCH(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "admin") {
    return NextResponse.json({ error: "Only admin can approve or reject make-up requests." }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const { id, status } = body;
  if (!id || (status !== "Approved" && status !== "Rejected")) {
    return NextResponse.json({ error: "Valid id and status ('Approved' or 'Rejected') are required." }, { status: 400 });
  }

  const outcome = await updateDb((db) => {
    const idx = db.makeups.findIndex((m) => m.id === id);
    if (idx === -1) return { httpStatus: 404, error: "Make-up request not found." };
    db.makeups[idx] = { ...db.makeups[idx], status };
    return { httpStatus: 200, makeup: db.makeups[idx] };
  });

  if (outcome.error) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.httpStatus });
  }
  return NextResponse.json({ ok: true, id, status });
}
