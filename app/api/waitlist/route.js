import { NextResponse } from "next/server";
import { readDb, updateDb } from "@/lib/db";
import { validateStudentInput } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ waitlist: db.waitlist || [] });
}

export async function POST(req) {
  try {
    const body = await req.json();
    const { valid, errors, clean } = validateStudentInput(body);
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
      return { httpStatus: 201, entry, position };
    });

    if (outcome.error) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.httpStatus });
    }
    return NextResponse.json({ entry: outcome.entry, position: outcome.position }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: "Failed to join waitlist.", detail: err.message }, { status: 500 });
  }
}
