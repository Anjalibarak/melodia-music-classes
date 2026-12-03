import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDb();
  const batches = db.batches.map((b) => {
    const taken = db.bookings.filter(
      (bk) => bk.batchId === b.id && bk.status !== "Cancelled" && bk.status !== "Refunded"
    ).length;
    return { ...b, booked: taken };
  });
  return NextResponse.json({ batches });
}
