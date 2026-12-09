import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Notice } from "./common";
import { formatMinutes, useAction } from "../lib/format";
import { Ticket, Inbox, MessageSquareReply, CheckCircle2, AlarmClock, CalendarDays, Users } from "lucide-react";
import StatCard from "./StatCard";
import "../styles/Dashboard.css";
import "../styles/Admin.css";

const isoDay = (date) => date.toISOString().slice(0, 10);

function BarList({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  if (!rows.length) return <div className="page-sub">No tickets in this period.</div>;
  return (
    <div className="bar-list">
      {rows.map((r) => (
        <div className="bar-row" key={r.label}>
          <span title={r.label} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${(r.count / max) * 100}%` }} /></div>
          <span className="bar-count">{r.count}</span>
        </div>
      ))}
    </div>
  );
}

// Step 5: the Reports module, for managers
export default function ReportsPage() {
  const { hasModule } = useAuth();
  const today = new Date();
  const [from, setFrom] = useState(isoDay(new Date(today.getTime() - 29 * 86400000)));
  const [to, setTo] = useState(isoDay(today));
  const [report, setReport] = useState(null);
  const action = useAction();

  const load = useCallback(() => action.run(async () => {
    setReport(await api(`/reports/summary?from=${from}&to=${to}`));
  }), [from, to]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  const s = report?.summary;
  // One slot per day in the range, including days with no tickets
  const days = [];
  if (report) {
    const counts = new Map(report.perDay.map((d) => [d.day, d]));
    for (let t = Date.parse(`${report.range.from}T00:00:00Z`); t <= Date.parse(`${report.range.to}T00:00:00Z`); t += 86400000) {
      const day = new Date(t).toISOString().slice(0, 10);
      days.push(counts.get(day) || { day, created: 0, resolved: 0 });
    }
  }
  const maxDay = Math.max(1, ...days.map((d) => d.created));

  return (
    <div>
      <div className="page-head">
        <div><div className="page-title">Reports</div><div className="page-sub">How support is performing for tickets raised between these dates.</div></div>
        <div className="form-row">
          <div className="form-field narrow"><label className="form-label">From</label><input className="input" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></div>
          <div className="form-field narrow"><label className="form-label">To</label><input className="input" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></div>
        </div>
      </div>
      <Notice error={action.error} />
      {!report ? <div className="page-sub">Loading…</div> : (
        <>
          <div className="stats-grid">
            <StatCard icon={Ticket} label="Tickets raised" value={s.total} />
            <StatCard icon={Inbox} label="Still open" value={s.byStatus.Open + s.byStatus.Pending} tone="var(--pending)" />
            <StatCard icon={MessageSquareReply} label="Average first reply" value={formatMinutes(s.avgFirstResponseMinutes)} tone="#0ea5a4" />
            <StatCard icon={CheckCircle2} label="Average time to resolve" value={formatMinutes(s.avgResolutionMinutes)} tone="var(--resolved)" />
            {hasModule("sla") && <StatCard icon={AlarmClock} label="Missed targets" value={s.responseBreaches + s.resolutionBreaches} tone="var(--danger)" />}
          </div>

          <div className="panel">
            <div className="panel-title"><CalendarDays size={18} />Tickets raised per day</div>
            {s.total === 0 ? <div className="page-sub">No tickets in this period.</div> : (
              <>
                <div className="day-chart">
                  {days.map((d, i) => <div key={d.day} className="day-bar" style={{ height: `${(d.created / maxDay) * 100}%`, opacity: d.created ? 1 : 0.18, animationDelay: `${Math.min(i, 30) * 0.015}s` }} title={`${d.day}: ${d.created} raised, ${d.resolved} since resolved`} />)}
                </div>
                <div className="day-chart-axis"><span>{days[0].day}</span><span>Busiest day: {maxDay} {maxDay === 1 ? "ticket" : "tickets"}</span><span>{days[days.length - 1].day}</span></div>
              </>
            )}
          </div>

          <div className="dashboard-grid">
            <div className="panel"><div className="panel-title" style={{ marginBottom: 16 }}>By category</div><BarList rows={report.byCategory} /></div>
            <div className="panel"><div className="panel-title" style={{ marginBottom: 16 }}>By department</div><BarList rows={report.byDepartment} /></div>
          </div>
          <div className="dashboard-grid">
            <div className="panel"><div className="panel-title" style={{ marginBottom: 16 }}>By priority</div><BarList rows={report.byPriority} /></div>
            <div className="panel"><div className="panel-title" style={{ marginBottom: 16 }}>By status</div>
              <BarList rows={Object.entries(s.byStatus).map(([label, count]) => ({ label, count }))} /></div>
          </div>

          <div className="panel">
            <div className="panel-title"><Users size={18} />Team workload</div>
            <div className="panel-sub">Tickets from this period assigned to each person.</div>
            <div className="table-wrap"><table className="data-table">
              <thead><tr><th>Agent</th><th>Assigned</th><th>Active</th><th>Resolved / closed</th><th>Avg resolution</th></tr></thead>
              <tbody>{report.agents.map((a) => (
                <tr key={a.agentId}><td className="strong">{a.name}</td><td>{a.assigned}</td><td>{a.active}</td><td>{a.done}</td><td>{formatMinutes(a.avgResolutionMinutes)}</td></tr>
              ))}</tbody>
            </table></div>
          </div>
        </>
      )}
    </div>
  );
}
