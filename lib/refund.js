// Refund rule:
// - 7 or more days before batch.start -> 100%
// - Less than 7 days before batch.start -> 50%
// - On or after batch.start -> 0%
export function calculateRefund(booking, batch, todayStr) {
  if (!booking || !batch) return { rate: 0, pct: 0, refundAmount: 0 };

  const paidBase =
    typeof booking.paidAmount === "number"
      ? booking.paidAmount
      : booking.status === "Paid"
      ? booking.amount || 0
      : 0;

  if (paidBase <= 0) return { rate: 0, pct: 0, refundAmount: 0 };

  const today = todayStr || new Date().toISOString().slice(0, 10);
  const startMs = new Date(batch.start + "T00:00:00").getTime();
  const todayMs = new Date(today + "T00:00:00").getTime();
  const daysBefore = Math.floor((startMs - todayMs) / (1000 * 60 * 60 * 24));

  const rate = daysBefore >= 7 ? 1 : daysBefore > 0 ? 0.5 : 0;
  const pct = Math.round(rate * 100);
  const refundAmount = Math.round(paidBase * rate);
  return { rate, pct, refundAmount, daysBefore };
}
