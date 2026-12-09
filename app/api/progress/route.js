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
  let list = db.progress || [];

  if (session.role === "student") {
    const email = session.email.toLowerCase();
    const myBookingIds = new Set(
      db.bookings.filter((b) => b.email.trim().toLowerCase() === email).map((b) => b.id)
    );
    list = list.filter((p) => myBookingIds.has(p.bookingId));
  } else if (session.role === "teacher") {
    const myBatchIds = new Set(
      db.batches.filter((b) => b.teacherId === session.teacherId).map((b) => b.id)
    );
    list = list.filter((p) => myBatchIds.has(p.batchId));
  }

  return NextResponse.json({ progress: list });
}

export async function POST(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "teacher" && session.role !== "admin") {
    return NextResponse.json({ error: "Only teachers or admin can add student progress." }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const bookingId = String(body.bookingId || "").trim();
  const topic = String(body.topic || "").trim();
  const remarks = String(body.remarks || "").trim();
  const rating = Number(body.rating);

  if (!bookingId || !topic || !remarks) {
    return NextResponse.json({ error: "Booking, topic, and remarks are required." }, { status: 400 });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Rating must be a whole number from 1 to 5." }, { status: 400 });
  }

  const outcome = await updateDb((db) => {
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) return { httpStatus: 404, error: "Booking not found." };
    if (booking.status === "Cancelled" || booking.status === "Refunded") {
      return { httpStatus: 400, error: "Cannot add progress for a cancelled booking." };
    }

    const batch = db.batches.find((b) => b.id === booking.batchId);
    if (!batch) return { httpStatus: 404, error: "Batch not found." };

    if (session.role === "teacher" && batch.teacherId !== session.teacherId) {
      return { httpStatus: 403, error: "You can only add progress for students in your own batches." };
    }

    if (!Array.isArray(db.progress)) db.progress = [];
    const entry = {
      id: "PRG-" + crypto.randomUUID().slice(0, 8),
      bookingId: booking.id,
      batchId: batch.id,
      student: booking.student,
      topic,
      rating,
      remarks,
      date: new Date().toISOString().slice(0, 10),
      addedBy: session.name,
    };
    db.progress.unshift(entry);
    return { httpStatus: 201, entry };
  });

  if (outcome.error) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.httpStatus });
  }
  return NextResponse.json({ entry: outcome.entry }, { status: 201 });
}
