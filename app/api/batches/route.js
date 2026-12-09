import { NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth";
import { readDb, updateDb } from "@/lib/db";
import { batchesClash } from "@/lib/clash";

export const dynamic = "force-dynamic";

const ALLOWED_LEVELS = new Set(["Beginner", "Intermediate", "Advanced"]);
const ALLOWED_MODES = new Set(["Online", "Studio"]);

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

export async function POST(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "teacher" && session.role !== "admin") {
    return NextResponse.json({ error: "Only teachers or admin can create batches." }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const title = String(body.title || "").trim();
  const level = String(body.level || "").trim();
  const days = String(body.days || "").trim();
  const time = String(body.time || "").trim();
  const mode = String(body.mode || "").trim();
  const sessions = Number(body.sessions);
  const seats = Number(body.seats);
  const fee = Number(body.fee);
  const start = String(body.start || "").trim();

  if (!title || !ALLOWED_LEVELS.has(level) || !days || !time || !ALLOWED_MODES.has(mode)) {
    return NextResponse.json({ error: "Please fill in title, level, days, time and mode." }, { status: 400 });
  }
  if (!Number.isInteger(sessions) || sessions < 1 || !Number.isInteger(seats) || seats < 1) {
    return NextResponse.json({ error: "Sessions and seats must be positive whole numbers." }, { status: 400 });
  }
  if (!Number.isFinite(fee) || fee < 0) {
    return NextResponse.json({ error: "Fee must be a valid non-negative amount." }, { status: 400 });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) {
    return NextResponse.json({ error: "Start date must be YYYY-MM-DD." }, { status: 400 });
  }

  const teacherMode = session.role === "admin" && body.teacherMode === "new" ? "new" : "existing";
  const teacherName = String(body.teacherName || "").trim();
  const instrument = String(body.instrument || "Piano").trim() || "Piano";
  const experience = Number(body.experience);
  const bio = String(body.bio || "").trim();

  if (teacherMode === "new" && (!teacherName || !bio || !Number.isFinite(experience) || experience < 0)) {
    return NextResponse.json(
      { error: "New teacher requires name, experience (years) and bio." },
      { status: 400 }
    );
  }

  const outcome = await updateDb((db) => {
    let targetTeacher = null;
    let createdTeacher = null;

    if (session.role === "teacher") {
      // Teachers can only create batches for themselves.
      targetTeacher = db.teachers.find((t) => t.id === session.teacherId);
      if (!targetTeacher) return { status: 404, error: "Teacher profile not found." };
      if (Number.isFinite(experience) && experience >= 0) targetTeacher.experience = Math.round(experience);
      if (bio) targetTeacher.bio = bio;
    } else if (teacherMode === "existing") {
      const requestedId = String(body.teacherId || "").trim();
      targetTeacher = db.teachers.find((t) => t.id === requestedId);
      if (!targetTeacher) return { status: 404, error: "Selected teacher was not found." };
      if (Number.isFinite(experience) && experience >= 0) targetTeacher.experience = Math.round(experience);
      if (bio) targetTeacher.bio = bio;
    } else {
      const baseSlug = teacherName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "teacher";
      const slug = db.teachers.some((t) => t.id === baseSlug)
        ? `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`
        : baseSlug;

      createdTeacher = {
        id: slug,
        name: teacherName,
        instrument,
        color: "#0f766e",
        experience: Math.round(experience),
        students: 0,
        price: Math.max(500, Math.round(fee / sessions)),
        languages: ["English", "Hindi"],
        availability: days.split("·").map((d) => d.trim()).filter(Boolean),
        bio,
        specialties: [level, instrument],
        reviews: [],
      };
      targetTeacher = createdTeacher;
    }

    // Reject if the new batch clashes with any existing batch taught by this same teacher.
    const candidate = { days, time };
    const teacherBatches = db.batches.filter((b) => b.teacherId === targetTeacher.id);
    const clash = teacherBatches.find((b) => batchesClash(candidate, b));
    if (clash) {
      return {
        status: 409,
        error: `Schedule clashes with ${targetTeacher.name}'s existing batch "${clash.title}" (${clash.days}, ${clash.time}).`,
      };
    }

    if (createdTeacher) {
      db.teachers.push(createdTeacher);
    }

    const maxNum = db.batches.reduce((max, b) => {
      const n = parseInt(String(b.id).replace(/^b/i, ""), 10);
      return Number.isNaN(n) ? max : Math.max(max, n);
    }, 0);

    const batch = {
      id: "b" + (maxNum + 1),
      teacherId: targetTeacher.id,
      title,
      level,
      days,
      time,
      mode,
      sessions,
      seats,
      fee: Math.round(fee),
      start,
    };

    db.batches.push(batch);
    return { status: 201, batch: { ...batch, booked: 0 }, teacher: createdTeacher || targetTeacher };
  });

  if (outcome.error) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json({ batch: outcome.batch, teacher: outcome.teacher }, { status: 201 });
}
