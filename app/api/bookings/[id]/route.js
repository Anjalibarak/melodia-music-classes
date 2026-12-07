import { NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth";
import { updateDb } from "@/lib/db";
import { calculateRefund } from "@/lib/refund";

export const dynamic = "force-dynamic";

export async function PATCH(req, { params }) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role === "teacher") {
    return NextResponse.json({ error: "Teachers cannot modify student bookings." }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const { id } = await params;
  const action = body?.action;
  if (action !== "pay" && action !== "cancel") {
    return NextResponse.json({ error: "Action must be 'pay' or 'cancel'." }, { status: 400 });
  }

  const outcome = await updateDb((db) => {
    const idx = db.bookings.findIndex((b) => b.id === id);
    if (idx === -1) return { httpStatus: 404, error: "Booking not found." };

    const bk = db.bookings[idx];

    if (session.role === "student" && bk.email.trim().toLowerCase() !== session.email.toLowerCase()) {
      return { httpStatus: 403, error: "You can only update your own bookings." };
    }

    if (action === "pay") {
      if (bk.status === "Paid" || bk.status === "Cancelled" || bk.status === "Refunded" || bk.status === "Trial") {
        return { httpStatus: 400, error: "This booking has no balance due." };
      }

      // For Partial (instalment) or Pending bookings, pay only the remaining dueAmount.
      const prevPaid = typeof bk.paidAmount === "number" ? bk.paidAmount : 0;
      const remaining =
        typeof bk.dueAmount === "number" ? bk.dueAmount : Math.max(0, (bk.amount || 0) - prevPaid);
      if (remaining <= 0) {
        return { httpStatus: 400, error: "No remaining balance due." };
      }

      const method = body.method || (bk.method === "Pay later" ? "UPI" : bk.method);
      const paidOn = new Date().toISOString().slice(0, 10);
      const history = Array.isArray(bk.payments) ? [...bk.payments] : [];
      if (history.length === 0 && prevPaid > 0) {
        history.push({ amount: prevPaid, date: bk.bookedOn, method: bk.method });
      }
      history.push({ amount: remaining, date: paidOn, method });

      const nextPaid = prevPaid + remaining;
      db.bookings[idx] = {
        ...bk,
        status: "Paid",
        paidAmount: nextPaid,
        dueAmount: 0,
        method,
        payments: history,
      };

      return {
        httpStatus: 200,
        data: {
          ok: true,
          id,
          status: "Paid",
          method,
          paidAmount: nextPaid,
          dueAmount: 0,
          payments: history,
        },
      };
    }

    // Cancel action
    if (bk.status === "Cancelled" || bk.status === "Refunded") {
      return { httpStatus: 400, error: "Booking is already cancelled." };
    }

    const batch = db.batches.find((b) => b.id === bk.batchId);
    const { refundAmount } = calculateRefund(bk, batch);
    const nextStatus = refundAmount > 0 ? "Refunded" : "Cancelled";

    db.bookings[idx] = { ...bk, status: nextStatus, refundAmount };

    // Promote first waitlisted student for this batch into a Pending booking.
    let promotedBooking = null;
    const waitIdx = db.waitlist.findIndex((w) => w.batchId === bk.batchId);
    if (waitIdx !== -1 && batch) {
      const [promoted] = db.waitlist.splice(waitIdx, 1);
      const maxNum = db.bookings.reduce((max, b) => {
        const n = parseInt(String(b.id).replace("BK-", ""), 10);
        return Number.isNaN(n) ? max : Math.max(max, n);
      }, 1000);
      const gst = Math.round(batch.fee * 0.18);
      const total = batch.fee + gst;
      promotedBooking = {
        id: "BK-" + (maxNum + 1),
        batchId: batch.id,
        student: promoted.student,
        email: promoted.email,
        phone: promoted.phone,
        bookedOn: new Date().toISOString().slice(0, 10),
        fee: batch.fee,
        discount: 0,
        coupon: "",
        gst,
        amount: total,
        paidAmount: 0,
        dueAmount: total,
        refundAmount: 0,
        payments: [],
        method: "Pay later",
        status: "Pending",
      };
      db.bookings.unshift(promotedBooking);
    }

    return {
      httpStatus: 200,
      data: { ok: true, id, status: nextStatus, refundAmount, promotedBooking },
    };
  });

  if (outcome.error) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.httpStatus });
  }
  return NextResponse.json(outcome.data);
}
