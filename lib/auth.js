import { SignJWT, jwtVerify } from "jose";

export const COOKIE_NAME = "melodia_session";

function getSecret() {
  // Secret key for signing JWT session cookies (set AUTH_SECRET in .env.local for production).
  return new TextEncoder().encode(
    process.env.AUTH_SECRET || "melodia-college-demo-secret-key-2026"
  );
}

// Sign a short session payload into a compact JWT using jose (Edge-compatible).
export async function signSession(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

// Verify a JWT session cookie and return its payload, or null if missing/tampered.
export async function verifySession(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload;
  } catch {
    return null;
  }
}

// Read and verify the session cookie inside an API Route Handler.
export async function getRequestSession(req) {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  return verifySession(token);
}
