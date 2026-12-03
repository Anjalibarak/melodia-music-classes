export default function StatusPill({ status }) {
  const cls = {
    Paid: "pill-ok",
    Pending: "pill-warn",
    Partial: "pill-warn",
    Trial: "pill-info",
    Cancelled: "pill-muted",
    Refunded: "pill-info",
  }[status] || "pill-muted";
  return <span className={`pill ${cls}`}>{status}</span>;
}
