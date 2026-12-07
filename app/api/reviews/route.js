import { NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth";
import { readDb, updateDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDb();
  const reviews = db.teachers.flatMap((t) => t.reviews || []);
  return NextResponse.json({ reviews });
}

export async function POST(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "student") {
    return NextResponse.json({ error: "Only students can post reviews." }, { status: 403 });
  }

  try {
    const { teacherId, stars, text } = await req.json();
    const cleanText = String(text || "").trim();
    const numStars = Number(stars);

    if (!teacherId || !cleanText) {
      return NextResponse.json({ error: "Please write a review comment." }, { status: 400 });
    }
    if (Number.isNaN(numStars) || numStars < 1 || numStars > 5) {
      return NextResponse.json({ error: "Rating must be between 1 and 5." }, { status: 400 });
    }

    const outcome = await updateDb((db) => {
      const teacher = db.teachers.find((t) => t.id === teacherId);
      if (!teacher) return { httpStatus: 404, error: "Teacher not found." };

      // Always verify active booking using the authenticated session identity.
      const sessionEmail = session.email.toLowerCase();
      const hasBooking = db.bookings.some((b) => {
        if (b.status === "Cancelled" || b.status === "Refunded") return false;
        if (b.email.trim().toLowerCase() !== sessionEmail) return false;
        const batch = db.batches.find((item) => item.id === b.batchId);
        return batch?.teacherId === teacherId;
      });
      if (!hasBooking) {
        return {
          httpStatus: 403,
          error: "Only students with an active booking for this teacher can post a review.",
        };
      }

      const review = {
        id: Date.now(),
        teacherId,
        name: session.name,
        email: session.email,
        stars: numStars,
        text: cleanText,
        createdOn: new Date().toISOString().slice(0, 10),
      };
      teacher.reviews = [review, ...(teacher.reviews || [])];
      return { httpStatus: 201, review };
    });

    if (outcome.error) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.httpStatus });
    }
    return NextResponse.json({ review: outcome.review }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: "Failed to save review.", detail: err.message }, { status: 500 });
  }
}
