import { NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth";
import { readDb, updateDb } from "@/lib/db";
import { validateStudentInput } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const db = await readDb();
  const list = db.waitlist || [];
  const withPosition = list.map((w) => {
    const sameBatch = list.filter((x) => x.batchId === w.batchId);
    const position = sameBatch.findIndex((x) => x.id === w.id) + 1;
    return { ...w, position };
  });

  if (session.role === "admin") {
    return NextResponse.json({ waitlist: withPosition });
  }
  if (session.role === "student") {
    const email = session.email.toLowerCase();
    return NextResponse.json({
      waitlist: withPosition.filter((w) => w.email.trim().toLowerCase() === email),
    });
  }
  return NextResponse.json({ waitlist: [] });
}

export async function POST(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "student") {
    return NextResponse.json({ error: "Only students can join a batch waitlist." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { valid, errors, clean } = validateStudentInput({
      student: body.student || session.name,
      email: session.email,
      phone: body.phone,
    });
    if (!valid) {
      const msg = Object.values(errors)[0] || "Invalid student details.";
      return NextResponse.json({ error: msg, errors }, { status: 400 });
    }

    const batchId = String(body.batchId || "").trim();
    if (!batchId) {
      return NextResponse.json({ error: "Batch ID is required." }, { status: 400 });
    }

    const outcome = await updateDb((db) => {
      const emailLower = clean.email.toLowerCase();
      const alreadyBooked = db.bookings.some(
        (b) =>
          b.batchId === batchId &&
          b.email.trim().toLowerCase() === emailLower &&
          b.status !== "Cancelled" &&
          b.status !== "Refunded"
      );
      if (alreadyBooked) {
        return { httpStatus: 400, error: "You already have an active booking for this batch." };
      }

      const alreadyWaiting = db.waitlist.some(
        (w) => w.batchId === batchId && w.email.trim().toLowerCase() === emailLower
      );
      if (alreadyWaiting) {
        return { httpStatus: 400, error: "This email is already on the waitlist for this batch." };
      }

      const maxNum = db.waitlist.reduce((max, w) => {
        const n = parseInt(String(w.id).replace("WL-", ""), 10);
        return Number.isNaN(n) ? max : Math.max(max, n);
      }, 0);

      const entry = {
        id: "WL-" + (maxNum + 1),
        batchId,
        student: clean.student,
        email: clean.email,
        phone: clean.phone,
        joinedOn: new Date().toISOString().slice(0, 10),
      };
      db.waitlist.push(entry);
      const position = db.waitlist.filter((w) => w.batchId === batchId).length;
      return { httpStatus: 201, entry: { ...entry, position }, position };
    });

    if (outcome.error) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.httpStatus });
    }
    return NextResponse.json({ entry: outcome.entry, position: outcome.position }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: "Failed to join waitlist.", detail: err.message }, { status: 500 });
  }
}
