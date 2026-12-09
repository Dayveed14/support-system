import { StatusBadge, PriorityBadge } from "./Badges";
import { formatDate } from "../lib/format";

// A ticket row for dashboard panels
export function TicketRow({ ticket, onSelect, showRequester = true, showStatus = true }) {
  return (
    <div className="recent-ticket-item" role="button" tabIndex={0}
      onClick={() => onSelect(ticket.id)} onKeyDown={(e) => e.key === "Enter" && onSelect(ticket.id)}>
      <div className="recent-ticket-info">
        <div className="recent-ticket-id">{ticket.id}</div>
        <div className="recent-ticket-title">{ticket.title}</div>
        <div className="recent-ticket-meta">
          {showRequester && <span>{ticket.requesterName}</span>}
          <span>{ticket.category}</span>
          <span>Updated {formatDate(ticket.updatedAt)}</span>
        </div>
      </div>
      <div className="recent-ticket-side">
        {showStatus && <StatusBadge status={ticket.status} />}
        <PriorityBadge priority={ticket.priority} level={ticket.priorityLevel} />
      </div>
    </div>
  );
}
