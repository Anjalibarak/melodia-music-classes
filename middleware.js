import { NextResponse } from "next/server";
import { COOKIE_NAME, verifySession } from "@/lib/auth";

// Next.js Middleware runs before pages render to enforce cookie-based role access on the server.
export async function middleware(req) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(COOKIE_NAME)?.value;
  const session = await verifySession(token);

  // Allow /login without an active session.
  if (pathname === "/login") {
    return NextResponse.next();
  }

  // Unauthenticated visitors are redirected straight to /login.
  if (!session) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Role-based route guards enforced on the server. (/learn is open to all logged-in roles.)
  if (pathname.startsWith("/dashboard") && session.role !== "admin") {
    return NextResponse.redirect(new URL("/not-allowed", req.url));
  }
  if (pathname.startsWith("/attendance") && session.role !== "teacher" && session.role !== "admin") {
    return NextResponse.redirect(new URL("/not-allowed", req.url));
  }
  if (pathname.startsWith("/bookings") && session.role !== "student") {
    return NextResponse.redirect(new URL("/not-allowed", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
