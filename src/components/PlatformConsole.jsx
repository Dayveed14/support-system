import { formatDate, useAction } from "../lib/format";
import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Notice, SecretBox } from "./common";
import { Headset, Building2, LogOut, Sparkles, Plus } from "lucide-react";
import "../styles/Admin.css";
import "../styles/Layout.css";

const slugify = (value) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

// Step 2 + 5: the platform owner onboards organizations and switches modules on for each
export default function PlatformConsole() {
  const { currentUser, logout } = useAuth();
  const [organizations, setOrganizations] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [selected, setSelected] = useState(null); // { organization, modules }
  const [inviteLink, setInviteLink] = useState("");
  const [form, setForm] = useState({ name: "", slug: "", plan: "standard", adminEmail: "", modules: [] });
  const [slugTouched, setSlugTouched] = useState(false);
  const list = useAction();
  const create = useAction();
  const detail = useAction();

  const load = useCallback(() => list.run(async () => {
    const data = await api("/platform/organizations");
    setOrganizations(data.organizations || []);
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  const openOrg = (id) => detail.run(async () => {
    const data = await api(`/platform/organizations/${id}`);
    setSelected({ organization: data.organization, modules: data.modules });
  });

  useEffect(() => {
    api("/platform/modules").then((d) => setCatalog(d.modules || [])).catch(() => {});
  }, []);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const toggleFormModule = (key) => set("modules", form.modules.includes(key) ? form.modules.filter((m) => m !== key) : [...form.modules, key]);

  const submit = (event) => {
    event.preventDefault();
    create.run(async () => {
      const data = await api("/platform/organizations", { method: "POST", body: form });
      setInviteLink(data.adminInvitation.inviteUrl);
      setForm({ name: "", slug: "", plan: "standard", adminEmail: "", modules: [] });
      setSlugTouched(false);
      await load();
    }, "Organization created. Send the invite link below to its admin.");
  };

  const toggleModule = (key) => detail.run(async () => {
    const enabled = !selected.modules.includes(key);
    const data = await api(`/platform/organizations/${selected.organization.id}/modules/${key}`, { method: "PUT", body: { enabled } });
    setSelected((s) => ({ ...s, modules: data.modules }));
  });

  const toggleStatus = () => detail.run(async () => {
    const status = selected.organization.status === "active" ? "suspended" : "active";
    const data = await api(`/platform/organizations/${selected.organization.id}`, { method: "PATCH", body: { status } });
    setSelected((s) => ({ ...s, organization: data.organization }));
    await load();
  });

  const reinvite = () => {
    const email = window.prompt("Email address for the new admin invitation:");
    if (!email) return;
    detail.run(async () => {
      const data = await api(`/platform/organizations/${selected.organization.id}/admin-invitations`, { method: "POST", body: { email } });
      setInviteLink(data.invitation.inviteUrl);
    });
  };

  return (
    <div className="layout-root">
      <aside className="sidebar">
        <div className="sidebar-logo"><div className="sidebar-logo-icon"><Headset size={20} strokeWidth={2.2} /></div><div className="sidebar-logo-text">SupportDesk platform</div></div>
        <div className="sidebar-user">
          <div className="sidebar-avatar">{currentUser.avatar}</div>
          <div className="sidebar-user-info"><div className="sidebar-user-name">{currentUser.name}</div><div className="sidebar-user-role">Platform owner</div></div>
        </div>
        <nav className="sidebar-nav">
          <button className="sidebar-nav-item active"><span className="nav-icon"><Building2 size={19} strokeWidth={2.1} /></span>Organizations</button>
        </nav>
        <div className="sidebar-footer"><button className="sidebar-logout-btn" onClick={logout}><LogOut size={18} strokeWidth={2.1} /><span>Sign out</span></button></div>
      </aside>

      <div className="layout-main">
        <div className="main-topbar"><div className="topbar-title">Platform console</div></div>
        <div className="main-content">
          <div className="page-head">
            <div><div className="page-title">Organizations</div><div className="page-sub">Every client organization on SupportDesk. Each one only ever sees its own data.</div></div>
          </div>

          {inviteLink && <SecretBox label="Admin invitation link (valid for 72 hours, works once). Send it to the organization's admin:" value={inviteLink} onClose={() => setInviteLink("")} />}

          <div className="panel">
            <div className="panel-title"><Sparkles size={18} />Onboard an organization</div>
            <div className="panel-sub">Creates it with default departments, categories and priorities, then invites its first admin.</div>
            <Notice error={create.error} success={create.success} />
            <form onSubmit={submit}>
              <div className="form-row">
                <div className="form-field"><label className="form-label">Organization name</label>
                  <input className="input" value={form.name} required minLength={2} maxLength={150} placeholder="e.g. Acme Microfinance Bank"
                    onChange={(e) => { set("name", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }} /></div>
                <div className="form-field"><label className="form-label">Slug (sign-in address)</label>
                  <input className="input" value={form.slug} required pattern={"[a-z0-9]([a-z0-9\\-]*[a-z0-9])?"} maxLength={60} placeholder="acme"
                    onChange={(e) => { setSlugTouched(true); set("slug", e.target.value.toLowerCase()); }} /></div>
                <div className="form-field narrow"><label className="form-label">Plan</label>
                  <input className="input" value={form.plan} maxLength={40} onChange={(e) => set("plan", e.target.value)} /></div>
                <div className="form-field"><label className="form-label">First admin's email</label>
                  <input className="input" type="email" value={form.adminEmail} required onChange={(e) => set("adminEmail", e.target.value)} placeholder="it.head@acme.com" /></div>
              </div>
              {catalog.length > 0 && (
                <div className="form-row" style={{ marginTop: 12, gap: 18 }}>
                  <span className="form-label">Start with these modules</span>
                  {catalog.map((m) => (
                    <label key={m.key} className="checkbox-row"><input type="checkbox" checked={form.modules.includes(m.key)} onChange={() => toggleFormModule(m.key)} />{m.name}</label>
                  ))}
                </div>
              )}
              <div style={{ marginTop: 14 }}><button className="btn-primary" disabled={create.busy}><Plus size={17} strokeWidth={2.6} />{create.busy ? "Creating…" : "Create organization"}</button></div>
            </form>
          </div>

          <div className="panel">
            <div className="panel-title"><Building2 size={18} />Organizations ({organizations.length})</div>
            <div className="panel-sub">Click one to manage its modules and status.</div>
            <Notice error={list.error} />
            {organizations.length === 0 ? <div className="page-sub">No organizations yet. Create the first one above.</div> : (
              <div className="table-wrap"><table className="data-table">
                <thead><tr><th>Name</th><th>Slug</th><th>Plan</th><th>Users</th><th>Tickets</th><th>Status</th><th>Created</th></tr></thead>
                <tbody>{organizations.map((o) => (
                  <tr key={o.id} className={`org-row ${selected?.organization.id === o.id ? "selected" : ""}`} onClick={() => openOrg(o.id)}>
                    <td className="strong">{o.name}</td><td>{o.slug}</td><td>{o.plan}</td><td>{o.userCount}</td><td>{o.ticketCount}</td>
                    <td><span className={`pill ${o.status === "active" ? "green" : "red"}`}>{o.status}</span></td>
                    <td>{formatDate(o.createdAt)}</td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
          </div>

          {selected && (
            <div className="panel">
              <div className="page-head" style={{ marginBottom: 12 }}>
                <div><div className="panel-title">{selected.organization.name}</div>
                  <div className="panel-sub" style={{ marginBottom: 0 }}>Sign-in link: <code>{window.location.origin}/?org={selected.organization.slug}</code></div></div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn-secondary btn-sm" onClick={reinvite} disabled={detail.busy}>Invite another admin</button>
                  <button className={`${selected.organization.status === "active" ? "btn-danger" : "btn-primary"} btn-sm`} onClick={toggleStatus} disabled={detail.busy}>
                    {selected.organization.status === "active" ? "Suspend" : "Reactivate"}
                  </button>
                </div>
              </div>
              <Notice error={detail.error} />
              <div className="module-grid">
                {catalog.map((m) => {
                  const on = selected.modules.includes(m.key);
                  return (
                    <div key={m.key} className={`module-card ${on ? "on" : ""}`}>
                      <div className="module-card-top">
                        <div className="module-card-name">{m.name}</div>
                        <button type="button" role="switch" aria-checked={on} aria-label={`${m.name} module`} className="switch" onClick={() => toggleModule(m.key)} disabled={detail.busy} />
                      </div>
                      <div className="module-card-desc">{m.description}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
