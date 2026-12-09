import { ROLE_LABELS, formatDate, useAction } from "../lib/format";
import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useOrg } from "../context/OrgContext";
import { useTickets } from "../context/TicketContext";
import { Notice, SecretBox } from "./common";
import { UserPlus, Users, MailCheck, Link2 } from "lucide-react";
import "../styles/Admin.css";

// Step 2 (organization side): the org admin invites staff and requesters and manages roles
export default function UsersPage() {
  const { currentUser } = useAuth();
  const { departments } = useOrg();
  const { refreshTickets } = useTickets();
  const [users, setUsers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [inviteLink, setInviteLink] = useState("");
  const [form, setForm] = useState({ email: "", role: "agent", departmentId: "" });
  const page = useAction();
  const invite = useAction();

  const load = useCallback(() => page.run(async () => {
    const [u, i] = await Promise.all([api("/users"), api("/users/invitations")]);
    setUsers(u.users || []);
    setInvitations(i.invitations || []);
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  const sendInvite = (event) => {
    event.preventDefault();
    invite.run(async () => {
      const body = { email: form.email, role: form.role, departmentId: form.departmentId ? Number(form.departmentId) : null };
      const data = await api("/users/invitations", { method: "POST", body });
      setInviteLink(data.invitation.inviteUrl);
      setForm((f) => ({ ...f, email: "" }));
      await load();
    }, "Invitation created. Copy the link below and send it to them.");
  };

  const updateUser = (user, changes) => page.run(async () => {
    await api(`/users/${user.id}`, { method: "PATCH", body: changes });
    await load();
    await refreshTickets();
  }, "User updated.");

  const revoke = (invitation) => page.run(async () => {
    await api(`/users/invitations/${invitation.id}`, { method: "DELETE" });
    await load();
  }, "Invitation revoked.");

  const pending = invitations.filter((i) => i.status === "pending");

  return (
    <div>
      <div className="page-head">
        <div><div className="page-title">People</div><div className="page-sub">Everyone in your organization. New people join through an invitation link you send them.</div></div>
      </div>

      {inviteLink && <SecretBox label="Invitation link (works once, expires in 72 hours):" value={inviteLink} onClose={() => setInviteLink("")} />}

      <div className="panel">
        <div className="panel-title"><UserPlus size={18} />Invite someone</div>
        <div className="panel-sub">Agents work tickets; requesters raise them; admins also manage settings and users.</div>
        <Notice error={invite.error} success={invite.success} />
        <form className="form-row" onSubmit={sendInvite}>
          <div className="form-field"><label className="form-label">Email</label>
            <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="colleague@company.com" /></div>
          <div className="form-field narrow"><label className="form-label">Role</label>
            <select className="select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="agent">Agent</option><option value="requester">Requester</option><option value="admin">Admin</option>
            </select></div>
          <div className="form-field"><label className="form-label">Department</label>
            <select className="select" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
              <option value="">None</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select></div>
          <button className="btn-primary" disabled={invite.busy}><Link2 size={16} />{invite.busy ? "Creating…" : "Create invite link"}</button>
        </form>
      </div>

      <Notice error={page.error} success={page.success} />

      <div className="panel">
        <div className="panel-title"><Users size={18} />Members ({users.length})</div>
        <div className="panel-sub">Deactivating an agent releases their open tickets back to the queue.</div>
        <div className="table-wrap"><table className="data-table">
          <thead><tr><th>Person</th><th>Role</th><th>Department</th><th>Status</th><th></th></tr></thead>
          <tbody>{users.map((u) => {
            const self = u.id === currentUser.id;
            return (
              <tr key={u.id}>
                <td><div className="person"><div className="person-avatar">{u.avatar}</div><div><div className="person-name">{u.name}{self && " (you)"}</div><div className="person-email">{u.email}</div></div></div></td>
                <td>
                  <select className="select" value={u.role} disabled={self || page.busy} onChange={(e) => updateUser(u, { role: e.target.value })}>
                    {["admin", "agent", "requester"].map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                  </select>
                </td>
                <td>
                  <select className="select" value={u.departmentId || ""} disabled={page.busy} onChange={(e) => updateUser(u, { departmentId: e.target.value ? Number(e.target.value) : null })}>
                    <option value="">None</option>
                    {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </td>
                <td><span className={`pill ${u.isActive ? "green" : "red"}`}>{u.isActive ? "active" : "inactive"}</span></td>
                <td><div className="row-actions">{!self && <button className={`btn-link ${u.isActive ? "danger" : ""}`} disabled={page.busy} onClick={() => updateUser(u, { isActive: !u.isActive })}>{u.isActive ? "Deactivate" : "Reactivate"}</button>}</div></td>
              </tr>
            );
          })}</tbody>
        </table></div>
      </div>

      <div className="panel">
        <div className="panel-title"><MailCheck size={18} />Invitations ({pending.length} waiting)</div>
        {invitations.length === 0 ? <div className="page-sub">No invitations sent yet.</div> : (
          <div className="table-wrap"><table className="data-table">
            <thead><tr><th>Email</th><th>Role</th><th>Status</th><th>Expires</th><th></th></tr></thead>
            <tbody>{invitations.slice(0, 30).map((i) => (
              <tr key={i.id}>
                <td className="strong">{i.email}</td><td>{ROLE_LABELS[i.role]}</td>
                <td><span className={`pill ${{ pending: "yellow", accepted: "green" }[i.status] || "muted"}`}>{i.status}</span></td>
                <td>{i.status === "pending" ? new Date(i.expiresAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }) : formatDate(i.createdAt)}</td>
                <td>{i.status === "pending" && <button className="btn-link danger" onClick={() => revoke(i)} disabled={page.busy}>Revoke</button>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </div>
  );
}
