import { useEffect, useState } from "react";
import { Timer, ShieldCheck } from "lucide-react";
import { api } from "../lib/api";
import { useTickets } from "../context/TicketContext";
import { PriorityBadge, SlaChip } from "./Badges";
import { formatDue } from "../lib/format";
import "../styles/Dashboard.css";

// Open tickets that have missed, or are about to miss, their response or resolution targets
export default function SlaOverviewCard({ onSelectTicket }) {
  const { tickets } = useTickets();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/sla/overview").then(setData).catch((err) => setError(err.message));
  }, [tickets]);

  return (
    <div className="dashboard-card">
      <div className="section-head">
        <div className="section-title"><Timer size={18} />Service targets</div>
        {data && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <span className="sla-chip breached">{data.counts.breached} overdue</span>
            <span className="sla-chip at_risk">{data.counts.atRisk} due soon</span>
            <span className="sla-chip on_track">{data.counts.onTrack} on track</span>
          </div>
        )}
      </div>
      {error ? <div className="dashboard-greeting-sub">{error}</div> : !data ? <div className="dashboard-greeting-sub">Loading…</div>
        : data.tickets.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon"><ShieldCheck size={24} /></div><div className="empty-state-text">Every open ticket is within its target.</div></div>
        ) : data.tickets.slice(0, 6).map((t) => (
          <div className="recent-ticket-item" key={t.dbId} role="button" tabIndex={0} onClick={() => onSelectTicket(t.id)} onKeyDown={(e) => e.key === "Enter" && onSelectTicket(t.id)}>
            <div className="recent-ticket-info">
              <div className="recent-ticket-id">{t.id}</div>
              <div className="recent-ticket-title">{t.title}</div>
              <div className="recent-ticket-meta"><span>{t.assignedAgentName || "Unassigned"}</span><span>Resolve by {formatDue(t.resolutionDueAt)}</span></div>
            </div>
            <div className="recent-ticket-side">
              <SlaChip sla={t.sla} />
              <PriorityBadge priority={t.priority} level={tickets.find((x) => x.dbId === t.dbId)?.priorityLevel} />
            </div>
          </div>
        ))}
    </div>
  );
}
