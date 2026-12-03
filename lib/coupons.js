// Validate coupon codes against the batch fee and the student's prior bookings.
export function validateCoupon(rawCode, fee, email, bookings = []) {
  const code = (rawCode || "").trim().toUpperCase();
  if (!code) {
    return { valid: true, code: "", discount: 0, label: "" };
  }

  const cleanEmail = (email || "").trim().toLowerCase();

  if (code === "FIRST10") {
    const alreadyUsed = bookings.some(
      (b) =>
        b.email?.trim().toLowerCase() === cleanEmail &&
        (b.coupon || "").toUpperCase() === "FIRST10"
    );
    if (alreadyUsed) {
      return { valid: false, error: "FIRST10 can only be used once per email." };
    }
    return {
      valid: true,
      code: "FIRST10",
      discount: Math.round(fee * 0.1),
      label: "10% off (FIRST10)",
    };
  }

  if (code === "SIBLING5") {
    return {
      valid: true,
      code: "SIBLING5",
      discount: Math.round(fee * 0.05),
      label: "5% off (SIBLING5)",
    };
  }

  return { valid: false, error: "Invalid coupon code. Try FIRST10 or SIBLING5." };
}
