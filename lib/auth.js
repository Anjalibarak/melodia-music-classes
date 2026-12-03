// Demo security PINs for Teacher and Admin portals (stored here for college demo).
export const TEACHER_PIN = "1122";
export const ADMIN_PIN = "9900";

// Pre-seeded demo student accounts so existing sample bookings can sign in right away.
export const defaultStudents = [
  { name: "Priya Sharma", email: "priya@example.com", password: "melodia123" },
  { name: "Arjun Nair", email: "arjun@example.com", password: "melodia123" },
  { name: "Ishaan Gupta", email: "ishaan@example.com", password: "melodia123" },
];

export function verifyPortalPin(portal, pin) {
  const clean = String(pin || "").trim();
  if (!clean) {
    return { ok: false, error: "Please enter the security PIN." };
  }
  if (portal === "teacher" && clean === TEACHER_PIN) {
    return { ok: true };
  }
  if (portal === "admin" && clean === ADMIN_PIN) {
    return { ok: true };
  }
  return { ok: false, error: "Incorrect security PIN. Access denied." };
}
