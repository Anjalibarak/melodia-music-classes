import { NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth";
import { readDb, updateDb } from "@/lib/db";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set(["note", "video", "pdf"]);

export async function GET(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const db = await readDb();
  let list = db.materials || [];

  if (session.role === "student") {
    const email = session.email.toLowerCase();
    // Students can only view lecture material for batches where they hold an active booking.
    const activeBatchIds = new Set(
      db.bookings
        .filter(
          (b) =>
            b.email.trim().toLowerCase() === email &&
            b.status !== "Cancelled" &&
            b.status !== "Refunded"
        )
        .map((b) => b.batchId)
    );
    list = list.filter((m) => activeBatchIds.has(m.batchId));
  } else if (session.role === "teacher") {
    const myBatchIds = new Set(
      db.batches.filter((b) => b.teacherId === session.teacherId).map((b) => b.id)
    );
    list = list.filter((m) => myBatchIds.has(m.batchId));
  }

  return NextResponse.json({ materials: list });
}

export async function POST(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "teacher" && session.role !== "admin") {
    return NextResponse.json({ error: "Only teachers or admin can add lecture material." }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const batchId = String(body.batchId || "").trim();
  const title = String(body.title || "").trim();
  const type = String(body.type || "note").trim();
  const content = String(body.content || "").trim();
  const url = String(body.url || "").trim();

  if (!batchId || !title || !ALLOWED_TYPES.has(type)) {
    return NextResponse.json({ error: "Batch, title, and valid type (note, video, pdf) are required." }, { status: 400 });
  }
  if (type === "note" && !content) {
    return NextResponse.json({ error: "Note text cannot be empty." }, { status: 400 });
  }
  if ((type === "video" || type === "pdf") && !/^https?:\/\/\S+$/i.test(url)) {
    return NextResponse.json({ error: "Please enter a valid http:// or https:// link." }, { status: 400 });
  }

  const outcome = await updateDb((db) => {
    const batch = db.batches.find((b) => b.id === batchId);
    if (!batch) return { httpStatus: 404, error: "Batch not found." };

    if (session.role === "teacher" && batch.teacherId !== session.teacherId) {
      return { httpStatus: 403, error: "You can only add material for your own batches." };
    }

    if (!Array.isArray(db.materials)) db.materials = [];
    const material = {
      id: "MAT-" + crypto.randomUUID().slice(0, 8),
      batchId,
      title,
      type,
      content,
      url: type === "note" ? "" : url,
      addedBy: session.name,
      createdOn: new Date().toISOString().slice(0, 10),
    };
    db.materials.unshift(material);
    return { httpStatus: 201, material };
  });

  if (outcome.error) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.httpStatus });
  }
  return NextResponse.json({ material: outcome.material }, { status: 201 });
}

export async function DELETE(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (session.role !== "teacher" && session.role !== "admin") {
    return NextResponse.json({ error: "Only teachers or admin can delete lecture material." }, { status: 403 });
  }

  let id = req.nextUrl.searchParams.get("id") || "";
  if (!id) {
    try {
      const body = await req.json();
      id = String(body.id || "").trim();
    } catch {}
  }
  if (!id) {
    return NextResponse.json({ error: "Material ID is required." }, { status: 400 });
  }

  const outcome = await updateDb((db) => {
    if (!Array.isArray(db.materials)) db.materials = [];
    const target = db.materials.find((m) => m.id === id);
    if (!target) return { httpStatus: 404, error: "Material not found." };

    const batch = db.batches.find((b) => b.id === target.batchId);
    if (session.role === "teacher" && batch?.teacherId !== session.teacherId) {
      return { httpStatus: 403, error: "You can only delete material from your own batches." };
    }

    db.materials = db.materials.filter((m) => m.id !== id);
    return { httpStatus: 200 };
  });

  if (outcome.error) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.httpStatus });
  }
  return NextResponse.json({ ok: true, id });
}
