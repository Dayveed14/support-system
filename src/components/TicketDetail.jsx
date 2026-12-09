import { useState } from "react";
import { useTickets } from "../context/TicketContext";
import { useAuth } from "../context/AuthContext";
import { StatusBadge, PriorityBadge, SlaChip } from "./Badges";
import { formatDate, formatDue } from "../lib/format";
import { ArrowLeft, Lock, Send, StickyNote, UserPlus, Undo2 } from "lucide-react";
import "../styles/TicketDetail.css";
import "../styles/Admin.css";

const STATUSES = ["Open", "Pending", "Resolved", "Closed"];
const ROLE_LABEL = { requester: "requester", agent: "agent", admin: "admin" };

export default function TicketDetail({ ticketId, onBack }) {
  const { getTicketById, replyToTicket, updateTicketStatus, assignTicket, agents } = useTickets();
  const { currentUser } = useAuth();
  const ticket = getTicketById(ticketId);
  const [reply, setReply] = useState("");
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  if (!ticket) return <div style={{ color: "var(--text-secondary)", padding: 40 }}>Ticket not found. <button className="btn-link" onClick={onBack}>Back to tickets</button></div>;

  const isStaff = currentUser.role === "agent" || currentUser.role === "admin";
  const isAdmin = currentUser.role === "admin";
  const isMine = ticket.assignedAgentId === currentUser.id;

  const runAction = async (action, successMessage) => {
    setBusy(true);
    setActionError("");
    setActionMessage("");
    try {
      await action();
      setActionMessage(successMessage);
    } catch (error) {
      setActionError(error.message || "The action could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  const handleReply = () => {
    if (!reply.trim() || busy) return;
    runAction(async () => {
      await replyToTicket(ticket, reply.trim(), isStaff && internal);
      setReply("");
      setInternal(false);
    }, internal ? "Internal note added." : "Reply sent.");
  };

  const handleStatus = (status) => {
    if (status === ticket.status || busy) return;
    runAction(() => updateTicketStatus(ticket, status), "Ticket status updated.");
  };

  return (
    <div className="ticket-detail-root">
      <button className="ticket-detail-back" onClick={onBack}><ArrowLeft size={16} strokeWidth={2.4} />Back to tickets</button>

      <div className="ticket-detail-header">
        <div className="ticket-detail-top">
          <div>
            <div className="ticket-detail-id">{ticket.id}{ticket.source !== "web" && <span className="pill">Raised via {ticket.source === "api" ? "API" : ticket.source}</span>}</div>
            <div className="ticket-detail-title">{ticket.title}</div>
          </div>
          <div className="ticket-detail-badges">
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} level={ticket.priorityLevel} />
            {["Open", "Pending"].includes(ticket.status) && <SlaChip sla={ticket.sla} />}
          </div>
        </div>
        <div className="ticket-meta-grid">
          <div className="ticket-meta-item"><div className="ticket-meta-label">Requester</div><div className="ticket-meta-value">{ticket.requesterName}</div></div>
          <div className="ticket-meta-item"><div className="ticket-meta-label">Category</div><div className="ticket-meta-value">{ticket.category}</div></div>
          <div className="ticket-meta-item"><div className="ticket-meta-label">Department</div><div className="ticket-meta-value">{ticket.departmentName || "—"}</div></div>
          <div className="ticket-meta-item"><div className="ticket-meta-label">Created</div><div className="ticket-meta-value">{formatDate(ticket.createdAt)}</div></div>
          <div className="ticket-meta-item"><div className="ticket-meta-label">Assigned to</div><div className="ticket-meta-value">{ticket.assignedAgentName || "—"}</div></div>
          {ticket.sla && (
            <>
              <div className="ticket-meta-item"><div className="ticket-meta-label">First reply due</div><div className="ticket-meta-value">{ticket.firstResponseAt ? `Answered ${formatDate(ticket.firstResponseAt)}` : formatDue(ticket.responseDueAt)}</div></div>
              <div className="ticket-meta-item"><div className="ticket-meta-label">Resolution due</div><div className="ticket-meta-value">{ticket.resolvedAt ? `Resolved ${formatDate(ticket.resolvedAt)}` : formatDue(ticket.resolutionDueAt)}</div></div>
            </>
          )}
        </div>
      </div>

      {(actionError || actionMessage) && (
        <div role="status" className={`notice ${actionError ? "error" : "success"}`}>{actionError || actionMessage}</div>
      )}

      <div className="ticket-detail-body">
        <div className="ticket-thread-panel">
          {ticket.thread.map((msg) => (
            <div key={msg.id} className={`thread-message ${msg.role !== "requester" ? "agent-msg" : ""} ${msg.isInternal ? "internal-note" : ""}`}>
              <div className="thread-msg-header">
                <div className={`thread-msg-avatar ${msg.role === "requester" ? "customer" : "agent"}`}>
                  {msg.authorName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                </div>
                <div><div className="thread-msg-author">{msg.authorName}</div></div>
                <span className={`thread-msg-role ${msg.role !== "requester" ? "agent-role" : ""}`}>{ROLE_LABEL[msg.role] || msg.role}</span>
                {msg.isInternal && <span className="internal-tag"><StickyNote size={13} />Internal note</span>}
                <span className="thread-msg-time">{formatDate(msg.timestamp)}</span>
              </div>
              <div className="thread-msg-body">{msg.message}</div>
            </div>
          ))}

          {ticket.status !== "Closed" ? (
            <div className={`reply-box ${internal ? "is-internal" : ""}`}>
              <textarea className="reply-textarea" maxLength={5000}
                placeholder={internal ? "Only your support team will see this note" : isStaff ? "Write a reply to the requester" : "Write a reply to the support team"}
                value={reply} onChange={(e) => setReply(e.target.value)} />
              <div className="reply-actions">
                {isStaff ? (
                  <label className="checkbox-row"><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} />Internal note</label>
                ) : <span />}
                <button className="btn-primary" onClick={handleReply} disabled={!reply.trim() || busy}>
                  {internal ? <StickyNote size={16} /> : <Send size={16} />}{busy ? "Sending…" : internal ? "Add note" : "Send reply"}
                </button>
              </div>
            </div>
          ) : (
            <div className="ticket-closed-note"><Lock size={16} />This ticket is closed. Reopen it to continue the conversation.</div>
          )}
        </div>

        {isStaff && (
          <div className="ticket-side-panel">
            <div className="side-card">
              <div className="side-card-title">Assignment</div>
              {isAdmin ? (
                <select className="assign-select" value={ticket.assignedAgentId || ""} disabled={busy}
                  onChange={(e) => runAction(() => assignTicket(ticket, e.target.value), "Assignment updated.")}>
                  <option value="">Unassigned</option>
                  {agents.map((a) => <option key={a.id} value={a.id}>{a.departmentName ? `${a.name} (${a.departmentName})` : a.name}</option>)}
                </select>
              ) : !ticket.assignedAgentId ? (
                <button className="btn-primary" style={{ width: "100%" }} disabled={busy}
                  onClick={() => runAction(() => assignTicket(ticket, currentUser.id), "You now own this ticket.")}><UserPlus size={16} />Take this ticket</button>
              ) : isMine ? (
                <button className="btn-secondary" style={{ width: "100%" }} disabled={busy}
                  onClick={() => runAction(async () => { await assignTicket(ticket, null); onBack(); }, "Ticket handed back to the queue.")}><Undo2 size={16} />Hand back to queue</button>
              ) : (
                <div style={{ fontSize: 14, color: "var(--ink-2)", fontWeight: 600 }}>{ticket.assignedAgentName} owns this ticket.</div>
              )}
            </div>

            <div className="side-card">
              <div className="side-card-title">Status</div>
              <div className="status-btn-grid">
                {STATUSES.map((s) => (
                  <button key={s} className={`status-btn ${ticket.status === s ? `active-${s.toLowerCase()}` : ""}`} onClick={() => handleStatus(s)} disabled={busy}>{s}</button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
