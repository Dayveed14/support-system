import { Inbox, Hourglass, CheckCircle2, Ticket, Plus, RefreshCw } from "lucide-react";
import { useTickets } from "../context/TicketContext";
import { useAuth } from "../context/AuthContext";
import StatCard from "./StatCard";
import { TicketRow } from "./dashboardBits";
import { greeting } from "../lib/format";
import "../styles/Dashboard.css";

export default function RequesterDashboard({ onSelectTicket, onNewTicket }) {
  const { tickets, ticketsLoading, ticketsError, refreshTickets } = useTickets();
  const { currentUser, organization } = useAuth();

  const mine = tickets.filter((t) => t.requesterId === currentUser.id);
  const count = (...s) => mine.filter((t) => s.includes(t.status)).length;
  const recent = [...mine].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 6);
  const v = (n) => (ticketsLoading ? "…" : n);

  return (
    <div>
      <div className="dashboard-greeting">
        <div className="dashboard-greeting-title">{greeting()}, {currentUser.name.split(" ")[0]}</div>
        <div className="dashboard-greeting-sub">Raise a request with {organization?.name || "the support team"} and follow it here until it's fixed.</div>
      </div>

      {ticketsError && <div className="notice error" role="alert">{ticketsError} <button className="btn-link" onClick={refreshTickets}><RefreshCw size={14} />Try again</button></div>}

      <div className="stats-grid">
        <StatCard icon={Inbox} label="Open" value={v(count("Open"))} tone="var(--open)" />
        <StatCard icon={Hourglass} label="Waiting on you or the team" value={v(count("Pending"))} tone="var(--pending)" />
        <StatCard icon={CheckCircle2} label="Resolved" value={v(count("Resolved", "Closed"))} tone="var(--resolved)" />
        <StatCard icon={Ticket} label="All your requests" value={v(mine.length)} tone="#7c3aed" />
      </div>

      <div className="dashboard-card">
        <div className="section-head">
          <div className="section-title">Your recent requests</div>
          <button className="btn-primary" onClick={onNewTicket}><Plus size={17} strokeWidth={2.6} />New ticket</button>
        </div>
        {ticketsLoading && recent.length === 0 ? <div className="empty-state"><div className="empty-state-text">Loading your requests…</div></div>
          : recent.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Ticket size={24} /></div>
              <div className="empty-state-title">No requests yet</div>
              <div className="empty-state-text">When something isn't working, raise a ticket and the right team will pick it up.</div>
            </div>
          ) : recent.map((t) => <TicketRow key={t.id} ticket={t} onSelect={onSelectTicket} showRequester={false} />)}
      </div>
    </div>
  );
}
