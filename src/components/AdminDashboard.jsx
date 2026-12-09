import { Inbox, Hourglass, CheckCircle2, Archive, Ticket, FolderKanban, Zap, UserPlus, Settings, BarChart3, RefreshCw, History } from "lucide-react";
import { useTickets } from "../context/TicketContext";
import { useAuth } from "../context/AuthContext";
import StatCard from "./StatCard";
import SlaOverviewCard from "./SlaOverviewCard";
import { TicketRow } from "./dashboardBits";
import { greeting } from "../lib/format";
import "../styles/Dashboard.css";

const CATEGORY_COLORS = ["var(--accent)", "#0ea5a4", "#f59e0b", "#ec4899", "#7c3aed", "#10b981", "#64748b"];

export default function AdminDashboard({ onSelectTicket, onNavigate }) {
  const { tickets, ticketsLoading, ticketsError, refreshTickets } = useTickets();
  const { currentUser, organization, hasModule } = useAuth();

  const count = (s) => tickets.filter((t) => t.status === s).length;
  const catMap = {};
  tickets.forEach((t) => { catMap[t.category] = (catMap[t.category] || 0) + 1; });
  const catData = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
  const maxCat = Math.max(...catData.map(([, n]) => n), 1);
  const recent = [...tickets].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 6);
  const v = (n) => (ticketsLoading ? "…" : n);

  return (
    <div>
      <div className="dashboard-greeting">
        <div className="dashboard-greeting-title">{greeting()}, {currentUser.name.split(" ")[0]}</div>
        <div className="dashboard-greeting-sub">Here's how {organization?.name || "your organization"}'s support is doing today.</div>
      </div>

      {ticketsError && <div className="notice error" role="alert">{ticketsError} <button className="btn-link" onClick={refreshTickets}><RefreshCw size={14} />Try again</button></div>}

      <div className="stats-grid">
        <StatCard icon={Inbox} label="Open" value={v(count("Open"))} tone="var(--open)" />
        <StatCard icon={Hourglass} label="Pending" value={v(count("Pending"))} tone="var(--pending)" />
        <StatCard icon={CheckCircle2} label="Resolved" value={v(count("Resolved"))} tone="var(--resolved)" />
        <StatCard icon={Archive} label="Closed" value={v(count("Closed"))} tone="var(--closed)" />
        <StatCard icon={Ticket} label="All tickets" value={v(tickets.length)} tone="#7c3aed" />
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-card">
          <div className="section-title"><FolderKanban size={18} />Tickets by category</div>
          {ticketsLoading ? <div className="dashboard-greeting-sub">Loading…</div>
            : catData.length === 0 ? <div className="empty-state"><div className="empty-state-text">Categories fill in as tickets arrive.</div></div> : (
              <div className="category-chart">
                {catData.slice(0, 7).map(([category, n], i) => (
                  <div className="category-row" key={category}>
                    <div className="category-dot" style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />
                    <div className="category-label" title={category}>{category}</div>
                    <div className="category-bar-wrap"><div className="category-bar" style={{ width: `${(n / maxCat) * 100}%`, background: CATEGORY_COLORS[i % CATEGORY_COLORS.length], animationDelay: `${i * 0.05}s` }} /></div>
                    <div className="category-count">{n}</div>
                  </div>
                ))}
              </div>
            )}
        </div>
        <div className="dashboard-card">
          <div className="section-title"><Zap size={18} />Quick actions</div>
          <p className="dashboard-greeting-sub" style={{ marginBottom: 18, marginTop: -6 }}>Bring your team in and shape how requests are sorted.</p>
          <div className="quick-actions">
            <button className="btn-primary" onClick={() => onNavigate("users")}><UserPlus size={17} />Invite people</button>
            <button className="btn-secondary" onClick={() => onNavigate("settings")}><Settings size={17} />Settings</button>
            {hasModule("reports") && <button className="btn-secondary" onClick={() => onNavigate("reports")}><BarChart3 size={17} />Reports</button>}
            <button className="btn-secondary" onClick={refreshTickets} disabled={ticketsLoading}><RefreshCw size={16} />{ticketsLoading ? "Refreshing…" : "Refresh"}</button>
          </div>
        </div>
      </div>

      {hasModule("sla") && <SlaOverviewCard onSelectTicket={onSelectTicket} />}

      <div className="dashboard-card">
        <div className="section-title"><History size={18} />Latest activity</div>
        {ticketsLoading && tickets.length === 0 ? <div className="dashboard-greeting-sub">Loading tickets…</div>
          : recent.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><Ticket size={24} /></div>
              <div className="empty-state-title">No tickets yet</div>
              <div className="empty-state-text">Invite your team and requesters. Their tickets will show up here.</div>
            </div>
          ) : recent.map((t) => <TicketRow key={t.id} ticket={t} onSelect={onSelectTicket} />)}
      </div>
    </div>
  );
}
