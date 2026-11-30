export default function StatusPill({ status }) {
  const cls = { Paid: "pill-ok", Pending: "pill-warn", Cancelled: "pill-muted", Refunded: "pill-info" }[status];
  return <span className={`pill ${cls}`}>{status}</span>;
}
