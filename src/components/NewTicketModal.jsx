import { useState } from "react";
import { Ticket, X, Send } from "lucide-react";
import { useTickets } from "../context/TicketContext";
import { useOrg } from "../context/OrgContext";
import { PriorityBadge } from "./Badges";
import "../styles/Modal.css";

export default function NewTicketModal({ onClose, onCreated }) {
  const { createTicket } = useTickets();
  const { categories, priorities, departments } = useOrg();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const defaultPriority = priorities.find((p) => p.level === 2) || priorities[0];
  const [form, setForm] = useState({
    title: "",
    description: "",
    categoryId: categories[0]?.id || "",
    priorityId: defaultPriority?.id || "",
    departmentId: "",
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const category = categories.find((c) => c.id === Number(form.categoryId));
  // Only ask for a department when the category doesn't already route to one
  const needsDepartment = category && !category.departmentId && departments.length > 1;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const ticket = await createTicket({
        title: form.title,
        description: form.description,
        categoryId: Number(form.categoryId),
        priorityId: Number(form.priorityId),
        departmentId: needsDepartment && form.departmentId ? Number(form.departmentId) : null,
      });
      onCreated && onCreated(ticket);
      onClose();
    } catch (err) {
      setError(err.message || "The ticket couldn't be created. Check the fields and try again.");
    } finally {
      setBusy(false);
    }
  };

  const notReady = !categories.length || !priorities.length;

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="new-ticket-title">
        <div className="modal-head">
          <div className="modal-head-icon"><Ticket size={22} /></div>
          <div>
            <div className="modal-title" id="new-ticket-title">New ticket</div>
            <div className="modal-subtitle">Tell us what's wrong. The right team will pick it up.</div>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>

        {notReady ? (
          <div className="login-error">Your organization hasn't set up categories and priorities yet. Ask your administrator.</div>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && <div className="login-error" role="alert">{error}</div>}
            <div className="modal-field">
              <label className="modal-label" htmlFor="nt-title">What's the problem?</label>
              <input id="nt-title" className="modal-input" placeholder="e.g. Can't sign in to the payroll portal" value={form.title}
                onChange={(e) => set("title", e.target.value)} minLength={4} maxLength={180} required autoFocus />
            </div>

            <div className="modal-row">
              <div className="modal-field">
                <label className="modal-label" htmlFor="nt-category">Category</label>
                <select id="nt-category" className="modal-select" value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              {needsDepartment && (
                <div className="modal-field">
                  <label className="modal-label" htmlFor="nt-dept">Department</label>
                  <select id="nt-dept" className="modal-select" value={form.departmentId} onChange={(e) => set("departmentId", e.target.value)}>
                    <option value="">Not sure</option>
                    {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              )}
            </div>

            <div className="modal-field">
              <span className="modal-label">How urgent is it?</span>
              <div className="choice-row" role="radiogroup" aria-label="Priority">
                {priorities.map((p) => (
                  <button type="button" key={p.id} role="radio" aria-checked={Number(form.priorityId) === p.id}
                    className={`choice ${Number(form.priorityId) === p.id ? "selected" : ""}`} onClick={() => set("priorityId", p.id)}>
                    <PriorityBadge priority={p.name} level={p.level} />
                  </button>
                ))}
              </div>
            </div>

            <div className="modal-field">
              <label className="modal-label" htmlFor="nt-desc">Details</label>
              <textarea id="nt-desc" className="modal-textarea" minLength={10} maxLength={10000} required
                placeholder="What happened, when, and what you've already tried. Include any error message."
                value={form.description} onChange={(e) => set("description", e.target.value)} />
            </div>

            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={busy}><Send size={16} />{busy ? "Submitting…" : "Submit ticket"}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
