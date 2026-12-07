import { NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth";
import { isEphemeralHost, readDb, updateDb } from "@/lib/db";
import { batchesClash } from "@/lib/clash";
import { validateCoupon } from "@/lib/coupons";
import { validateStudentInput } from "@/lib/validate";

export const dynamic = "force-dynamic";

const ALLOWED_METHODS = new Set(["UPI", "Card", "Net banking", "Pay later", "Free trial"]);

export async function GET(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const db = await readDb();
  let visible = db.bookings;

  if (session.role === "student") {
    const email = session.email.toLowerCase();
    visible = db.bookings.filter((b) => b.email.trim().toLowerCase() === email);
  } else if (session.role === "teacher") {
    const myBatchIds = new Set(
      db.batches.filter((b) => b.teacherId === session.teacherId).map((b) => b.id)
    );
    visible = db.bookings.filter((b) => myBatchIds.has(b.batchId));
  }

  return NextResponse.json({
    bookings: visible,
    storage: isEphemeralHost() ? "ephemeral" : "file",
  });
}

export async function POST(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "student") {
    return NextResponse.json({ error: "Only student accounts can book classes." }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  // Always tie student bookings to the authenticated session email.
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

  const isTrial = body.status === "Trial";
  const method = isTrial ? "Free trial" : String(body.method || "UPI");
  if (!ALLOWED_METHODS.has(method)) {
    return NextResponse.json({ error: "Unsupported payment method." }, { status: 400 });
  }

  const isInstalment = Boolean(body.instalment) && !isTrial && method !== "Pay later";
  const couponCode = isTrial ? "" : String(body.coupon || "").trim();

  const outcome = await updateDb((db) => {
    const targetBatch = db.batches.find((b) => b.id === batchId);
    if (!targetBatch) return { status: 404, error: "Selected batch was not found." };

    const taken = db.bookings.filter(
      (b) => b.batchId === batchId && b.status !== "Cancelled" && b.status !== "Refunded"
    ).length;
    if (taken >= targetBatch.seats) {
      return { status: 409, error: "This batch is now full. Please join the waitlist instead." };
    }

    const cleanEmail = clean.email.toLowerCase();
    const myBookings = db.bookings.filter((b) => b.email.trim().toLowerCase() === cleanEmail);
    const activeMine = myBookings.filter((b) => b.status !== "Cancelled" && b.status !== "Refunded");

    if (activeMine.some((b) => b.batchId === batchId)) {
      return { status: 409, error: "You already have an active booking for this batch." };
    }

    if (isTrial) {
      if (targetBatch.level !== "Beginner") {
        return { status: 400, error: "Free trial is only available for beginner batches." };
      }
      if (myBookings.some((b) => b.batchId === batchId && b.status === "Trial")) {
        return { status: 409, error: "You have already used your free trial for this batch." };
      }
    }

    const clash = activeMine.find((b) => {
      const existingBatch = db.batches.find((item) => item.id === b.batchId);
      return batchesClash(targetBatch, existingBatch);
    });
    if (clash) {
      const clashBatch = db.batches.find((item) => item.id === clash.batchId);
      return {
        status: 409,
        error: `Schedule clashes with ${clashBatch.title} (${clashBatch.days}, ${clashBatch.time}).`,
      };
    }

    // Recompute coupon, fee, GST and total on the server.
    const fee = isTrial ? 0 : targetBatch.fee;
    let discount = 0;
    let appliedCoupon = "";
    if (!isTrial && couponCode) {
      const check = validateCoupon(couponCode, fee, clean.email, db.bookings);
      if (!check.valid) return { status: 400, error: check.error };
      discount = check.discount;
      appliedCoupon = check.code;
    }

    const discountedFee = Math.max(0, fee - discount);
    const gst = Math.round(discountedFee * 0.18);
    const total = discountedFee + gst;
    const status = isTrial ? "Trial" : method === "Pay later" ? "Pending" : isInstalment ? "Partial" : "Paid";
    const paidAmount = isTrial || method === "Pay later" ? 0 : isInstalment ? Math.round(total / 2) : total;
    const dueAmount = Math.max(0, total - paidAmount);
    const bookedOn = new Date().toISOString().slice(0, 10);

    const maxNum = db.bookings.reduce((max, b) => {
      const n = parseInt(String(b.id).replace("BK-", ""), 10);
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, 1000);

    const booking = {
      id: "BK-" + (maxNum + 1),
      batchId,
      student: clean.student,
      email: clean.email,
      phone: clean.phone,
      bookedOn,
      fee,
      discount,
      coupon: appliedCoupon,
      gst,
      amount: total,
      paidAmount,
      dueAmount,
      refundAmount: 0,
      payments: paidAmount > 0 ? [{ amount: paidAmount, date: bookedOn, method }] : [],
      method,
      status,
    };

    db.bookings.unshift(booking);
    return { status: 201, booking };
  });

  if (outcome.error) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json({ booking: outcome.booking }, { status: 201 });
}
