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

  try {
    const { id } = await params;
    const { action } = await req.json();

    const outcome = await updateDb((db) => {
      const idx = db.bookings.findIndex((b) => b.id === id);
      if (idx === -1) return { httpStatus: 404, error: "Booking not found." };

      const bk = db.bookings[idx];

      // Students can only pay or cancel their own bookings.
      if (session.role === "student" && bk.email.trim().toLowerCase() !== session.email.toLowerCase()) {
        return { httpStatus: 403, error: "You can only update your own bookings." };
      }

      if (action === "pay") {
        const method = bk.method === "Pay later" ? "UPI" : bk.method;
        db.bookings[idx] = {
          ...bk,
          status: "Paid",
          paidAmount: bk.amount,
          dueAmount: 0,
          method,
        };
        return {
          httpStatus: 200,
          data: { ok: true, id, status: "Paid", method, paidAmount: bk.amount, dueAmount: 0 },
        };
      }

      if (action === "cancel") {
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
            method: "Pay later",
            status: "Pending",
          };
          db.bookings.unshift(promotedBooking);
        }

        return {
          httpStatus: 200,
          data: { ok: true, id, status: nextStatus, refundAmount, promotedBooking },
        };
      }

      return { httpStatus: 400, error: "Unsupported action." };
    });

    if (outcome.error) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.httpStatus });
    }
    return NextResponse.json(outcome.data);
  } catch (err) {
    return NextResponse.json({ error: "Failed to update booking.", detail: err.message }, { status: 500 });
  }
}
