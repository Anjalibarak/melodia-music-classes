import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { updateDb, readDb } from "@/lib/db";
import { COOKIE_NAME, signSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  try {
    const mode = body.mode === "register" ? "register" : "login";
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const name = String(body.name || "").trim();

    if (!/^\S+@\S+\.\S+$/.test(email) || !password) {
      return NextResponse.json({ error: "Please enter a valid email and password." }, { status: 400 });
    }

    let userPayload = null;

    if (mode === "register") {
      if (!name) {
        return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
      }
      if (password.length < 4) {
        return NextResponse.json({ error: "Password must be at least 4 characters." }, { status: 400 });
      }

      const outcome = await updateDb((db) => {
        if (db.users.some((u) => u.email.toLowerCase() === email)) {
          return { error: "An account with this email already exists.", status: 409 };
        }
        const passwordHash = bcrypt.hashSync(password, 8);
        const newUser = {
          id: "usr-" + crypto.randomUUID().slice(0, 8),
          role: "student",
          name,
          email,
          passwordHash,
        };
        db.users.push(newUser);
        return { user: { role: "student", name, email } };
      });

      if (outcome.error) {
        return NextResponse.json({ error: outcome.error }, { status: outcome.status });
      }
      userPayload = outcome.user;
    } else {
      const db = await readDb();
      const found = db.users.find((u) => u.email.toLowerCase() === email);
      if (!found || !bcrypt.compareSync(password, found.passwordHash)) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }
      userPayload = {
        role: found.role,
        name: found.name,
        email: found.email,
        ...(found.teacherId ? { teacherId: found.teacherId } : {}),
      };
    }

    const token = await signSession(userPayload);
    const res = NextResponse.json({ user: userPayload });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
