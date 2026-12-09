// A dashboard number. tone colours the icon tile.
export default function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="stat-card" style={tone ? { "--tone": tone } : undefined}>
      <div className="stat-card-icon"><Icon size={19} strokeWidth={2.2} /></div>
      <div className="stat-card-value">{value}</div>
      <div className="stat-card-label">{label}</div>
    </div>
  );
}
