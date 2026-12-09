import { Timer } from "lucide-react";

export function StatusBadge({ status }) {
  const map = { Open: "open", Pending: "pending", Resolved: "resolved", Closed: "closed" };
  return <span className={`badge badge-${map[status] || "open"}`}>{status}</span>;
}

// Organizations name their own priorities, so urgency comes from the level (1 = lowest)
export function PriorityBadge({ priority, level }) {
  const cls = level >= 4 ? "critical" : level === 3 ? "high" : level === 2 ? "medium" : "low";
  return (
    <span className={`priority-badge priority-${cls}`} title={`Priority: ${priority}`}>
      <span className="priority-bars" aria-hidden="true"><i /><i /><i /><i /></span>{priority}
    </span>
  );
}

const SLA_LABEL = { breached: "Overdue", at_risk: "Due soon", on_track: "On track", met: "Met" };

// The worse of the response and resolution targets
export function SlaChip({ sla }) {
  if (!sla) return null;
  const order = ["breached", "at_risk", "on_track", "met"];
  const worst = order.find((s) => sla.response === s || sla.resolution === s);
  if (!worst) return null;
  return (
    <span className={`sla-chip ${worst}`} title={`First response: ${sla.response.replace("_", " ")}. Resolution: ${sla.resolution.replace("_", " ")}.`}>
      <Timer size={13} strokeWidth={2.4} />{SLA_LABEL[worst]}
    </span>
  );
}
