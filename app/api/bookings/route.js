import { NextResponse } from "next/server";
import { isEphemeralHost, readDb, updateDb } from "@/lib/db";
import { batchesClash } from "@/lib/clash";
import { validateCoupon } from "@/lib/coupons";
import { validateStudentInput } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({
    bookings: db.bookings,
    storage: isEphemeralHost() ? "ephemeral" : "file",
  });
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
    const isTrial = body.status === "Trial";
    const method = isTrial ? "Free trial" : String(body.method || "UPI");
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
        return { status: 400, error: "This email already has an active booking for this batch." };
      }

      if (isTrial) {
        if (targetBatch.level !== "Beginner") {
          return { status: 400, error: "Free trial is only available for beginner batches." };
        }
        if (myBookings.some((b) => b.batchId === batchId && b.status === "Trial")) {
          return { status: 400, error: "You have already used your free trial for this batch." };
        }
      }

      const clash = activeMine.find((b) => {
        const existingBatch = db.batches.find((item) => item.id === b.batchId);
        return batchesClash(targetBatch, existingBatch);
      });
      if (clash) {
        const clashBatch = db.batches.find((item) => item.id === clash.batchId);
        return {
          status: 400,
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
        bookedOn: new Date().toISOString().slice(0, 10),
        fee,
        discount,
        coupon: appliedCoupon,
        gst,
        amount: total,
        paidAmount,
        dueAmount,
        refundAmount: 0,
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
  } catch (err) {
    return NextResponse.json({ error: "Failed to save booking.", detail: err.message }, { status: 500 });
  }
}
