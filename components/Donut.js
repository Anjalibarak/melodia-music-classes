export default function Donut({ paid, pending, label = "collected" }) {
  const total = paid + pending || 1;
  const pct = Math.round((paid / total) * 100);
  const r = 52;
  const c = 2 * Math.PI * r;

  return (
    <div className="donut">
      <svg viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#e5e7eb" strokeWidth="18" />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke="#0f766e"
          strokeWidth="18"
          strokeDasharray={`${(pct / 100) * c} ${c}`}
          transform="rotate(-90 70 70)"
        />
      </svg>
      <div className="donut-label">
        <strong>{pct}%</strong>
        <span className="muted small">{label}</span>
      </div>
    </div>
  );
}
