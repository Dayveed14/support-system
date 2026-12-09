import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useOrg } from "../context/OrgContext";
import { Notice } from "./common";
import { formatMinutes, useAction } from "../lib/format";
import { Headset, Building2, Palette, Network, Tags, Gauge } from "lucide-react";
import "../styles/Admin.css";

// Step 4 (departments, categories, priorities) and step 7 (branding), all per organization
export default function SettingsPage() {
  const [tab, setTab] = useState("organization");
  const [settings, setSettings] = useState(null);
  const { refreshOrg } = useOrg();
  const { refreshSession } = useAuth();
  const action = useAction();

  const load = useCallback(async () => {
    setSettings(await api("/settings"));
  }, []);

  useEffect(() => { action.run(load); }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  // Every change refreshes the settings, the lists used by the ticket form, and the branding
  const save = (fn, message) => action.run(async () => {
    await fn();
    await Promise.all([load(), refreshOrg(), refreshSession()]);
  }, message);

  const tabs = [["organization", "Organization and branding"], ["departments", "Departments"], ["categories", "Categories"], ["priorities", "Priorities and targets"]];

  return (
    <div>
      <div className="page-head">
        <div><div className="page-title">Settings</div><div className="page-sub">How tickets are sorted and how your workspace looks. Changes only affect your organization.</div></div>
      </div>
      <div className="tabs">
        {tabs.map(([id, label]) => <button key={id} className={`tab ${tab === id ? "active" : ""}`} onClick={() => { setTab(id); action.setError(""); action.setSuccess(""); }}>{label}</button>)}
      </div>
      <Notice error={action.error} success={action.success} />
      {!settings ? <div className="page-sub">Loading…</div> : (
        <>
          {tab === "organization" && <OrganizationTab organization={settings.organization} save={save} busy={action.busy} />}
          {tab === "departments" && <DepartmentsTab departments={settings.departments} save={save} busy={action.busy} />}
          {tab === "categories" && <CategoriesTab categories={settings.categories} departments={settings.departments} save={save} busy={action.busy} />}
          {tab === "priorities" && <PrioritiesTab priorities={settings.priorities} save={save} busy={action.busy} />}
        </>
      )}
    </div>
  );
}

function OrganizationTab({ organization, save, busy }) {
  const [form, setForm] = useState({
    name: organization.name,
    supportEmail: organization.supportEmail || "",
    allowSelfSignup: organization.allowSelfSignup,
    logoUrl: organization.logoUrl || "",
    primaryColor: organization.primaryColor || "#4338f5",
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const signInUrl = `${window.location.origin}/?org=${organization.slug}`;

  const submit = (e) => {
    e.preventDefault();
    save(() => api("/settings/organization", { method: "PATCH", body: { ...form, supportEmail: form.supportEmail || null, logoUrl: form.logoUrl || null } }), "Organization updated.");
  };

  return (
    <form onSubmit={submit}>
      <div className="panel">
        <div className="panel-title"><Building2 size={18} />Organization</div>
        <div className="panel-sub">Your sign-in page: <code>{signInUrl}</code></div>
        <div className="form-row">
          <div className="form-field"><label className="form-label">Name</label><input className="input" value={form.name} required minLength={2} maxLength={150} onChange={(e) => set("name", e.target.value)} /></div>
          <div className="form-field"><label className="form-label">Support email (optional)</label><input className="input" type="email" value={form.supportEmail} onChange={(e) => set("supportEmail", e.target.value)} /></div>
        </div>
        <label className="checkbox-row" style={{ marginTop: 14 }}>
          <input type="checkbox" checked={form.allowSelfSignup} onChange={(e) => set("allowSelfSignup", e.target.checked)} />
          Let people create their own requester account from the sign-in page (otherwise invitation only)
        </label>
      </div>

      <div className="panel">
        <div className="panel-title"><Palette size={18} />Branding</div>
        <div className="panel-sub">Shown on your sign-in page and across the app for everyone in your organization.</div>
        <div className="form-row">
          <div className="form-field"><label className="form-label">Logo URL (https)</label><input className="input" type="url" placeholder="https://yourcompany.com/logo.png" value={form.logoUrl} onChange={(e) => set("logoUrl", e.target.value)} /></div>
          <div className="form-field narrow"><label className="form-label">Brand colour</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input type="color" className="input-color" value={form.primaryColor} onChange={(e) => set("primaryColor", e.target.value)} />
              <input className="input" value={form.primaryColor} pattern="#[0-9a-fA-F]{6}" onChange={(e) => set("primaryColor", e.target.value)} />
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16 }}>
          {form.logoUrl ? <img src={form.logoUrl} alt="" style={{ width: 42, height: 42, borderRadius: 13, objectFit: "contain", background: "#fff", padding: 4, border: "1px solid var(--line)" }} /> : <div style={{ width: 42, height: 42, borderRadius: 13, background: form.primaryColor, color: "#fff", display: "grid", placeItems: "center" }}><Headset size={21} /></div>}
          <span style={{ fontWeight: 800, fontSize: 16 }}>{form.name}</span>
          <span style={{ background: form.primaryColor, color: "#fff", height: 36, padding: "0 16px", borderRadius: 999, fontSize: 13.5, fontWeight: 700, display: "inline-flex", alignItems: "center" }}>Button preview</span>
        </div>
      </div>
      <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
    </form>
  );
}

function DepartmentsTab({ departments, save, busy }) {
  const [name, setName] = useState("");
  const add = (e) => {
    e.preventDefault();
    save(async () => { await api("/settings/departments", { method: "POST", body: { name } }); setName(""); }, "Department added.");
  };
  const rename = (d) => {
    const next = window.prompt("Rename department", d.name);
    if (next && next !== d.name) save(() => api(`/settings/departments/${d.id}`, { method: "PATCH", body: { name: next } }), "Department renamed.");
  };
  return (
    <div className="panel">
      <div className="panel-title"><Network size={18} />Departments</div>
      <div className="panel-sub">Teams that tickets are routed to, e.g. IT, Card Services, HR. Agents only see unassigned tickets from their own department.</div>
      <form className="form-row" onSubmit={add} style={{ marginBottom: 16 }}>
        <div className="form-field"><input className="input" placeholder="New department name" value={name} required maxLength={100} onChange={(e) => setName(e.target.value)} /></div>
        <button className="btn-primary" disabled={busy}>Add</button>
      </form>
      <table className="data-table"><thead><tr><th>Name</th><th>Status</th><th></th></tr></thead>
        <tbody>{departments.map((d) => (
          <tr key={d.id}>
            <td className="strong">{d.name}</td>
            <td><span className={`pill ${d.isActive ? "green" : "muted"}`}>{d.isActive ? "active" : "hidden"}</span></td>
            <td><div className="row-actions">
              <button className="btn-link" onClick={() => rename(d)} disabled={busy}>Rename</button>
              <button className={`btn-link ${d.isActive ? "danger" : ""}`} disabled={busy}
                onClick={() => save(() => api(`/settings/departments/${d.id}`, { method: "PATCH", body: { isActive: !d.isActive } }), d.isActive ? "Department hidden." : "Department restored.")}>
                {d.isActive ? "Hide" : "Restore"}</button>
            </div></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function CategoriesTab({ categories, departments, save, busy }) {
  const [form, setForm] = useState({ name: "", departmentId: "" });
  const add = (e) => {
    e.preventDefault();
    save(async () => {
      await api("/settings/categories", { method: "POST", body: { name: form.name, departmentId: form.departmentId ? Number(form.departmentId) : null } });
      setForm({ name: "", departmentId: "" });
    }, "Category added.");
  };
  const rename = (c) => {
    const next = window.prompt("Rename category", c.name);
    if (next && next !== c.name) save(() => api(`/settings/categories/${c.id}`, { method: "PATCH", body: { name: next } }), "Category renamed.");
  };
  return (
    <div className="panel">
      <div className="panel-title"><Tags size={18} />Categories</div>
      <div className="panel-sub">What people choose when raising a ticket. A category linked to a department sends its tickets straight there.</div>
      <form className="form-row" onSubmit={add} style={{ marginBottom: 16 }}>
        <div className="form-field"><input className="input" placeholder="New category, e.g. ATM / Card" value={form.name} required maxLength={100} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="form-field"><select className="select" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
          <option value="">No department</option>{departments.filter((d) => d.isActive).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select></div>
        <button className="btn-primary" disabled={busy}>Add</button>
      </form>
      <table className="data-table"><thead><tr><th>Name</th><th>Routes to</th><th>Status</th><th></th></tr></thead>
        <tbody>{categories.map((c) => (
          <tr key={c.id}>
            <td className="strong">{c.name}</td>
            <td><select className="select" value={c.departmentId || ""} disabled={busy}
              onChange={(e) => save(() => api(`/settings/categories/${c.id}`, { method: "PATCH", body: { departmentId: e.target.value ? Number(e.target.value) : null } }), "Routing updated.")}>
              <option value="">No department</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select></td>
            <td><span className={`pill ${c.isActive ? "green" : "muted"}`}>{c.isActive ? "active" : "hidden"}</span></td>
            <td><div className="row-actions">
              <button className="btn-link" onClick={() => rename(c)} disabled={busy}>Rename</button>
              <button className={`btn-link ${c.isActive ? "danger" : ""}`} disabled={busy}
                onClick={() => save(() => api(`/settings/categories/${c.id}`, { method: "PATCH", body: { isActive: !c.isActive } }), c.isActive ? "Category hidden." : "Category restored.")}>
                {c.isActive ? "Hide" : "Restore"}</button>
            </div></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function PrioritiesTab({ priorities, save, busy }) {
  const { hasModule } = useAuth();
  const [form, setForm] = useState({ name: "", level: 2, responseMinutes: "", resolutionMinutes: "" });
  const [editing, setEditing] = useState(null);
  const minutes = (v) => (v === "" || v == null ? null : Number(v));

  const add = (e) => {
    e.preventDefault();
    save(async () => {
      await api("/settings/priorities", { method: "POST", body: { name: form.name, level: Number(form.level), responseMinutes: minutes(form.responseMinutes), resolutionMinutes: minutes(form.resolutionMinutes) } });
      setForm({ name: "", level: 2, responseMinutes: "", resolutionMinutes: "" });
    }, "Priority added.");
  };

  const saveEdit = () => save(async () => {
    await api(`/settings/priorities/${editing.id}`, { method: "PATCH", body: { name: editing.name, level: Number(editing.level), responseMinutes: minutes(editing.responseMinutes), resolutionMinutes: minutes(editing.resolutionMinutes) } });
    setEditing(null);
  }, "Priority updated.");

  return (
    <div className="panel">
      <div className="panel-title"><Gauge size={18} />Priorities and response targets</div>
      <div className="panel-sub">
        Level sets the colour (1 = lowest, 4+ = critical). Targets are in minutes: 60 = 1 hour, 1440 = 1 day.
        {!hasModule("sla") && " Your plan doesn't include the SLA module, so targets are saved but not tracked."}
      </div>
      <form className="form-row" onSubmit={add} style={{ marginBottom: 16 }}>
        <div className="form-field"><label className="form-label">Name</label><input className="input" value={form.name} required maxLength={50} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="form-field narrow"><label className="form-label">Level</label><input className="input" type="number" min={1} max={10} value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} /></div>
        <div className="form-field narrow"><label className="form-label">Respond in</label><input className="input" type="number" min={1} placeholder="min" value={form.responseMinutes} onChange={(e) => setForm({ ...form, responseMinutes: e.target.value })} /></div>
        <div className="form-field narrow"><label className="form-label">Resolve in</label><input className="input" type="number" min={1} placeholder="min" value={form.resolutionMinutes} onChange={(e) => setForm({ ...form, resolutionMinutes: e.target.value })} /></div>
        <button className="btn-primary" disabled={busy}>Add</button>
      </form>
      <table className="data-table"><thead><tr><th>Name</th><th>Level</th><th>First response</th><th>Resolution</th><th>Status</th><th></th></tr></thead>
        <tbody>{priorities.map((p) => editing?.id === p.id ? (
          <tr key={p.id}>
            <td><input className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></td>
            <td><input className="input" type="number" min={1} max={10} value={editing.level} onChange={(e) => setEditing({ ...editing, level: e.target.value })} style={{ width: 70 }} /></td>
            <td><input className="input" type="number" min={1} value={editing.responseMinutes ?? ""} onChange={(e) => setEditing({ ...editing, responseMinutes: e.target.value })} style={{ width: 100 }} /></td>
            <td><input className="input" type="number" min={1} value={editing.resolutionMinutes ?? ""} onChange={(e) => setEditing({ ...editing, resolutionMinutes: e.target.value })} style={{ width: 100 }} /></td>
            <td />
            <td><div className="row-actions"><button className="btn-primary btn-sm" onClick={saveEdit} disabled={busy}>Save</button><button className="btn-secondary btn-sm" onClick={() => setEditing(null)}>Cancel</button></div></td>
          </tr>
        ) : (
          <tr key={p.id}>
            <td className="strong">{p.name}</td><td>{p.level}</td>
            <td>{formatMinutes(p.responseMinutes)}</td><td>{formatMinutes(p.resolutionMinutes)}</td>
            <td><span className={`pill ${p.isActive ? "green" : "muted"}`}>{p.isActive ? "active" : "hidden"}</span></td>
            <td><div className="row-actions">
              <button className="btn-link" onClick={() => setEditing({ ...p })} disabled={busy}>Edit</button>
              <button className={`btn-link ${p.isActive ? "danger" : ""}`} disabled={busy}
                onClick={() => save(() => api(`/settings/priorities/${p.id}`, { method: "PATCH", body: { isActive: !p.isActive } }), p.isActive ? "Priority hidden." : "Priority restored.")}>
                {p.isActive ? "Hide" : "Restore"}</button>
            </div></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
