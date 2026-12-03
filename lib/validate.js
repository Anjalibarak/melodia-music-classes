// Shared validation helper used on both client forms and server API routes.
export function validateStudentInput({ student, email, phone }) {
  const errors = {};
  const cleanName = String(student || "").trim();
  const cleanEmail = String(email || "").trim();
  const cleanPhone = String(phone || "").trim();

  if (!cleanName) {
    errors.student = "Please enter the student's name.";
  }
  if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
    errors.email = "Please enter a valid email address.";
  }
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    errors.phone = "Enter a 10-digit Indian mobile number starting with 6-9.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    clean: { student: cleanName, email: cleanEmail, phone: cleanPhone },
  };
}
