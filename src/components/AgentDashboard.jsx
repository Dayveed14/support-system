import { UserCheck, Inbox, Hourglass, CheckCircle2, ClipboardList, BellRing, PartyPopper } from "lucide-react";
import { useTickets } from "../context/TicketContext";
import { useAuth } from "../context/AuthContext";
import StatCard from "./StatCard";
import SlaOverviewCard from "./SlaOverviewCard";
import { TicketRow } from "./dashboardBits";
import { greeting } from "../lib/format";
import "../styles/Dashboard.css";

export default function AgentDashboard({ onSelectTicket }) {
  const { tickets } = useTickets();
  const { currentUser, hasModule } = useAuth();

  const mine = tickets.filter((t) => t.assignedAgentId === currentUser.id);
  const count = (...s) => mine.filter((t) => s.includes(t.status)).length;
  const unassigned = tickets.filter((t) => !t.assignedAgentId && t.status === "Open")
    .sort((a, b) => b.priorityLevel - a.priorityLevel || new Date(a.createdAt) - new Date(b.createdAt));
  const recent = mine.filter((t) => ["Open", "Pending"].includes(t.status))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 5);

  return (
    <div>
      <div className="dashboard-greeting">
        <div className="dashboard-greeting-title">{greeting()}, {currentUser.name.split(" ")[0]}</div>
        <div className="dashboard-greeting-sub">
          {unassigned.length ? `${unassigned.length} ${unassigned.length === 1 ? "ticket is" : "tickets are"} waiting for someone to pick ${unassigned.length === 1 ? "it" : "them"} up.` : "The queue is clear. Nice work."}
        </div>
      </div>

      <div className="stats-grid">
        <StatCard icon={UserCheck} label="Assigned to you" value={mine.length} />
        <StatCard icon={Inbox} label="Open" value={count("Open")} tone="var(--open)" />
        <StatCard icon={Hourglass} label="Pending" value={count("Pending")} tone="var(--pending)" />
        <StatCard icon={CheckCircle2} label="Resolved" value={count("Resolved", "Closed")} tone="var(--resolved)" />
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <div className="section-title"><ClipboardList size={18} />Your active tickets</div>
          {recent.length === 0
            ? <div className="empty-state"><div className="empty-state-text">Nothing active. Take a ticket from the queue to get started.</div></div>
            : recent.map((t) => <TicketRow key={t.id} ticket={t} onSelect={onSelectTicket} />)}
        </div>
        <div className="dashboard-card">
          <div className="section-title"><BellRing size={18} />Waiting to be picked up</div>
          {unassigned.length === 0
            ? <div className="empty-state"><div className="empty-state-icon"><PartyPopper size={24} /></div><div className="empty-state-text">Every ticket has an owner.</div></div>
            : unassigned.slice(0, 5).map((t) => <TicketRow key={t.id} ticket={t} onSelect={onSelectTicket} showStatus={false} />)}
        </div>
      </div>
      {hasModule("sla") && <SlaOverviewCard onSelectTicket={onSelectTicket} />}
    </div>
  );
}
