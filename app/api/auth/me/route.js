import { NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({
    user: {
      role: session.role,
      name: session.name,
      email: session.email,
      ...(session.teacherId ? { teacherId: session.teacherId } : {}),
    },
  });
}
