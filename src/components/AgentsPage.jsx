import { UsersRound } from "lucide-react";
import { useTickets } from "../context/TicketContext";
import { StatusBadge } from "./Badges";
import "../styles/Dashboard.css";
import "../styles/Admin.css";

// The support team at a glance: each person's live workload, split by status
export default function AgentsPage({ onSelectTicket }) {
  const { tickets, agents } = useTickets();
  const busiest = Math.max(1, ...agents.map((a) => tickets.filter((t) => t.assignedAgentId === a.id && ["Open", "Pending"].includes(t.status)).length));

  return (
    <div>
      <div className="page-head">
        <div><div className="page-title">Agents</div><div className="page-sub">Who is working on what right now. Use this to spread the load before anyone is swamped.</div></div>
      </div>

      {agents.length === 0 ? (
        <div className="panel"><div className="empty-state">
          <div className="empty-state-icon"><UsersRound size={24} /></div>
          <div className="empty-state-title">No agents yet</div>
          <div className="empty-state-text">Invite agents from People. They'll appear here with their workload.</div>
        </div></div>
      ) : (
        <div className="agent-grid">
          {agents.map((agent) => {
            const mine = tickets.filter((t) => t.assignedAgentId === agent.id);
            const open = mine.filter((t) => t.status === "Open").length;
            const pending = mine.filter((t) => t.status === "Pending").length;
            const done = mine.filter((t) => ["Resolved", "Closed"].includes(t.status)).length;
            const active = mine.filter((t) => ["Open", "Pending"].includes(t.status))
              .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 3);

            return (
              <div key={agent.id} className="panel agent-card">
                <div className="person">
                  <div className="person-avatar" style={{ width: 44, height: 44, fontSize: 14 }}>{agent.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}</div>
                  <div style={{ minWidth: 0 }}>
                    <div className="person-name">{agent.name}</div>
                    <div className="person-email">{agent.departmentName || "No department"}{agent.role === "admin" ? ", admin" : ""}</div>
                  </div>
                </div>

                <div className="agent-load">
                  <div className="agent-load-track" title={`${open} open, ${pending} pending`}>
                    <div style={{ width: `${(open / busiest) * 100}%`, background: "var(--open)" }} />
                    <div style={{ width: `${(pending / busiest) * 100}%`, background: "var(--pending)" }} />
                  </div>
                  <div className="agent-load-legend">
                    <span><i style={{ background: "var(--open)" }} />{open} open</span>
                    <span><i style={{ background: "var(--pending)" }} />{pending} pending</span>
                    <span><i style={{ background: "var(--resolved)" }} />{done} resolved</span>
                  </div>
                </div>

                {active.length === 0 ? <div className="person-email">Nothing active right now.</div> : active.map((t) => (
                  <div className="recent-ticket-item" key={t.id} role="button" tabIndex={0} onClick={() => onSelectTicket(t.id)} onKeyDown={(e) => e.key === "Enter" && onSelectTicket(t.id)}>
                    <div className="recent-ticket-info">
                      <div className="recent-ticket-id">{t.id}</div>
                      <div className="recent-ticket-title">{t.title}</div>
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
