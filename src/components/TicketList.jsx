import { useState } from "react";
import { Search, Ticket } from "lucide-react";
import { StatusBadge, PriorityBadge, SlaChip } from "./Badges";
import { formatDate } from "../lib/format";
import { useOrg } from "../context/OrgContext";
import "../styles/TicketList.css";

export default function TicketList({ tickets, onSelect, title, subtitle, headerAction }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const { priorities } = useOrg();
  const showSla = tickets.some((t) => t.sla);

  const q = search.trim().toLowerCase();
  const filtered = tickets.filter((t) => {
    const matchSearch = !q || [t.title, t.id, t.requesterName, t.category].some((v) => (v || "").toLowerCase().includes(q));
    return matchSearch && (statusFilter === "All" || t.status === statusFilter) && (priorityFilter === "All" || t.priority === priorityFilter);
  });

  return (
    <div>
      <div className="ticket-list-header">
        <div>
          <div className="ticket-list-title">{title}</div>
          {subtitle && <div className="ticket-list-subtitle">{subtitle}</div>}
        </div>
        {headerAction}
      </div>

      <div className="ticket-filters">
        <div className="filter-search-wrap">
          <Search size={17} />
          <input className="filter-search" placeholder="Search by title, ticket number or person" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search tickets" />
        </div>
        <select className="filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
          <option value="All">Any status</option>
          {["Open", "Pending", "Resolved", "Closed"].map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} aria-label="Filter by priority">
          <option value="All">Any priority</option>
          {priorities.map((p) => <option key={p.id}>{p.name}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="ticket-table-wrap">
          <div className="empty-state">
            <div className="empty-state-icon"><Ticket size={24} /></div>
            <div className="empty-state-title">{tickets.length ? "Nothing matches those filters" : "No tickets here yet"}</div>
            <div className="empty-state-text">{tickets.length ? "Clear the search or pick a different status or priority." : "New tickets will appear here as soon as they're raised."}</div>
          </div>
        </div>
      ) : (
        <div className="ticket-table-wrap">
          <table className="ticket-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Title</th>
                <th>Category</th>
                <th>Status</th>
                <th>Priority</th>
                {showSla && <th>Target</th>}
                <th>Owner</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ticket) => (
                <tr key={ticket.id} onClick={() => onSelect(ticket.id)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onSelect(ticket.id)}>
                  <td className="ticket-id-cell">{ticket.id}</td>
                  <td className="ticket-title-cell"><span>{ticket.title}</span><small>{ticket.requesterName}</small></td>
                  <td className="ticket-category-cell">{ticket.category}{ticket.departmentName && <small>{ticket.departmentName}</small>}</td>
                  <td><StatusBadge status={ticket.status} /></td>
                  <td><PriorityBadge priority={ticket.priority} level={ticket.priorityLevel} /></td>
                  {showSla && <td>{["Open", "Pending"].includes(ticket.status) ? <SlaChip sla={ticket.sla} /> : null}</td>}
                  <td>
                    {ticket.assignedAgentName ? (
                      <div className="ticket-agent-cell">
                        <div className="agent-mini-avatar">{ticket.assignedAgentName.split(" ").map((n) => n[0]).join("").slice(0, 2)}</div>
                        {ticket.assignedAgentName}
                      </div>
                    ) : <span className="unassigned-text">Unassigned</span>}
                  </td>
                  <td className="ticket-date-cell">{formatDate(ticket.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
