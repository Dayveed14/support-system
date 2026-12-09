import { formatDate, useAction } from "../lib/format";
import { useCallback, useEffect, useState } from "react";
import { API_URL, api } from "../lib/api";
import { Notice, SecretBox } from "./common";
import { KeyRound, Webhook, BookOpen, Send as SendIcon } from "lucide-react";
import "../styles/Admin.css";

// Step 6: API keys and webhooks so an organization's own systems can talk to its helpdesk
export default function IntegrationsPage() {
  const [tab, setTab] = useState("keys");
  return (
    <div>
      <div className="page-head">
        <div><div className="page-title">Integrations</div><div className="page-sub">Connect your own systems: create tickets from them, and get notified when tickets change.</div></div>
      </div>
      <div className="tabs">
        <button className={`tab ${tab === "keys" ? "active" : ""}`} onClick={() => setTab("keys")}>API keys</button>
        <button className={`tab ${tab === "webhooks" ? "active" : ""}`} onClick={() => setTab("webhooks")}>Webhooks</button>
        <button className={`tab ${tab === "docs" ? "active" : ""}`} onClick={() => setTab("docs")}>Developer guide</button>
      </div>
      {tab === "keys" && <ApiKeysTab />}
      {tab === "webhooks" && <WebhooksTab />}
      {tab === "docs" && <DocsTab />}
    </div>
  );
}

function ApiKeysTab() {
  const [keys, setKeys] = useState([]);
  const [name, setName] = useState("");
  const [newKey, setNewKey] = useState("");
  const action = useAction();

  const load = useCallback(async () => setKeys((await api("/integrations/api-keys")).apiKeys || []), []);
  useEffect(() => { action.run(load); }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  const create = (e) => {
    e.preventDefault();
    action.run(async () => {
      const data = await api("/integrations/api-keys", { method: "POST", body: { name } });
      setNewKey(data.apiKey.key);
      setName("");
      await load();
    });
  };

  const revoke = (key) => {
    if (!window.confirm(`Revoke "${key.name}"? Systems using it will stop working immediately.`)) return;
    action.run(async () => { await api(`/integrations/api-keys/${key.id}`, { method: "DELETE" }); await load(); }, "Key revoked.");
  };

  return (
    <>
      {newKey && <SecretBox label="Your new API key. Copy it now: it will not be shown again." value={newKey} onClose={() => setNewKey("")} />}
      <div className="panel">
        <div className="panel-title"><KeyRound size={18} />API keys</div>
        <div className="panel-sub">Give each system its own key so you can revoke one without affecting the others.</div>
        <Notice error={action.error} success={action.success} />
        <form className="form-row" onSubmit={create} style={{ marginBottom: 16 }}>
          <div className="form-field"><input className="input" placeholder="What will use this key? e.g. Core banking alerts" value={name} required maxLength={100} onChange={(e) => setName(e.target.value)} /></div>
          <button className="btn-primary" disabled={action.busy}>Create key</button>
        </form>
        {keys.length === 0 ? <div className="page-sub">No keys yet.</div> : (
          <table className="data-table"><thead><tr><th>Name</th><th>Key starts with</th><th>Last used</th><th>Status</th><th></th></tr></thead>
            <tbody>{keys.map((k) => (
              <tr key={k.id}>
                <td className="strong">{k.name}</td><td><code>{k.keyPrefix}…</code></td><td>{k.lastUsedAt ? formatDate(k.lastUsedAt) : "Never"}</td>
                <td><span className={`pill ${k.revokedAt ? "red" : "green"}`}>{k.revokedAt ? "revoked" : "active"}</span></td>
                <td>{!k.revokedAt && <button className="btn-link danger" onClick={() => revoke(k)} disabled={action.busy}>Revoke</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </>
  );
}

function WebhooksTab() {
  const [hooks, setHooks] = useState([]);
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState({ url: "", events: [] });
  const [newSecret, setNewSecret] = useState("");
  const [deliveries, setDeliveries] = useState({ hookId: null, rows: [] });
  const action = useAction();

  const load = useCallback(async () => {
    const data = await api("/integrations/webhooks");
    setHooks(data.webhooks || []);
    setEvents(data.events || []);
  }, []);
  useEffect(() => { action.run(load); }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleEvent = (event) => setForm((f) => ({ ...f, events: f.events.includes(event) ? f.events.filter((e) => e !== event) : [...f.events, event] }));

  const create = (e) => {
    e.preventDefault();
    action.run(async () => {
      const data = await api("/integrations/webhooks", { method: "POST", body: form });
      setNewSecret(data.webhook.secret);
      setForm({ url: "", events: [] });
      await load();
    });
  };

  const test = (hook) => action.run(async () => {
    const { result } = await api(`/integrations/webhooks/${hook.id}/test`, { method: "POST" });
    if (!result.success) throw new Error(`Test failed: ${result.error}`);
    if (deliveries.hookId === hook.id) await showDeliveries(hook);
  }, "Test delivery succeeded.");

  const toggle = (hook) => action.run(async () => { await api(`/integrations/webhooks/${hook.id}`, { method: "PATCH", body: { isActive: !hook.isActive } }); await load(); });

  const remove = (hook) => {
    if (!window.confirm(`Delete the webhook to ${hook.url}?`)) return;
    action.run(async () => { await api(`/integrations/webhooks/${hook.id}`, { method: "DELETE" }); await load(); }, "Webhook deleted.");
  };

  const showDeliveries = async (hook) => {
    const data = await api(`/integrations/webhooks/${hook.id}/deliveries`);
    setDeliveries({ hookId: hook.id, rows: data.deliveries || [] });
  };

  return (
    <>
      {newSecret && <SecretBox label="Signing secret for this webhook. Copy it now: use it to verify that requests really come from SupportDesk." value={newSecret} onClose={() => setNewSecret("")} />}
      <div className="panel">
        <div className="panel-title"><Webhook size={18} />Webhooks</div>
        <div className="panel-sub">SupportDesk sends a signed POST request to your URL when these events happen.</div>
        <Notice error={action.error} success={action.success} />
        <form onSubmit={create} style={{ marginBottom: 18 }}>
          <div className="form-row">
            <div className="form-field"><input className="input" type="url" placeholder="https://your-system.com/hooks/supportdesk" value={form.url} required onChange={(e) => setForm({ ...form, url: e.target.value })} /></div>
            <button className="btn-primary" disabled={action.busy || !form.events.length}>Add webhook</button>
          </div>
          <div className="form-row" style={{ marginTop: 10, gap: 16 }}>
            {events.map((event) => <label key={event} className="checkbox-row"><input type="checkbox" checked={form.events.includes(event)} onChange={() => toggleEvent(event)} />{event}</label>)}
          </div>
        </form>
        {hooks.length === 0 ? <div className="page-sub">No webhooks yet.</div> : (
          <div className="table-wrap"><table className="data-table"><thead><tr><th>URL</th><th>Events</th><th>Status</th><th></th></tr></thead>
            <tbody>{hooks.map((h) => (
              <tr key={h.id}>
                <td className="strong" style={{ wordBreak: "break-all" }}>{h.url}</td>
                <td>{h.events.join(", ")}</td>
                <td><span className={`pill ${h.isActive ? "green" : "muted"}`}>{h.isActive ? "active" : "paused"}</span></td>
                <td><div className="row-actions">
                  <button className="btn-link" onClick={() => test(h)} disabled={action.busy}>Send test</button>
                  <button className="btn-link" onClick={() => showDeliveries(h)}>Deliveries</button>
                  <button className="btn-link" onClick={() => toggle(h)} disabled={action.busy}>{h.isActive ? "Pause" : "Resume"}</button>
                  <button className="btn-link danger" onClick={() => remove(h)} disabled={action.busy}>Delete</button>
                </div></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
      {deliveries.hookId && (
        <div className="panel">
          <div className="panel-title">Recent deliveries</div>
          {deliveries.rows.length === 0 ? <div className="page-sub">Nothing sent yet.</div> : (
            <table className="data-table"><thead><tr><th>Event</th><th>Result</th><th>HTTP</th><th>When</th><th>Error</th></tr></thead>
              <tbody>{deliveries.rows.map((d) => (
                <tr key={d.id}><td>{d.event}</td><td><span className={`pill ${d.success ? "green" : "red"}`}>{d.success ? "delivered" : "failed"}</span></td>
                  <td>{d.statusCode ?? "—"}</td><td>{formatDate(d.createdAt)}</td><td>{d.error || ""}</td></tr>
              ))}</tbody>
            </table>
          )}
        </div>
      )}
    </>
  );
}

function DocsTab() {
  const curlCreate = `curl -X POST ${API_URL}/v1/tickets \\
  -H "X-Api-Key: sdk_your_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "requesterEmail": "customer@example.com",
    "requesterName": "Ada Obi",
    "title": "Transfer failed",
    "description": "NIP transfer failed but I was debited.",
    "categoryId": 1,
    "priorityId": 3
  }'`;
  const verify = `// Node.js: verify a webhook really came from SupportDesk
const crypto = require("crypto");
const expected = "sha256=" + crypto
  .createHmac("sha256", process.env.SUPPORTDESK_WEBHOOK_SECRET)
  .update(req.headers["x-supportdesk-timestamp"] + "." + rawBody)
  .digest("hex");
const valid = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(req.headers["x-supportdesk-signature"]));`;
  return (
    <>
      <div className="panel">
        <div className="panel-title"><BookOpen size={18} />Ticket API</div>
        <div className="panel-sub">Send your key in the <code>X-Api-Key</code> header. Category and priority IDs are listed under Settings.</div>
        <table className="data-table" style={{ marginBottom: 14 }}><tbody>
          <tr><td className="strong">GET /v1/tickets</td><td>List tickets (optional <code>?status=Open</code>)</td></tr>
          <tr><td className="strong">GET /v1/tickets/TKT-00012</td><td>One ticket with its public replies</td></tr>
          <tr><td className="strong">POST /v1/tickets</td><td>Create a ticket for a requester (matched by email, or created)</td></tr>
        </tbody></table>
        <pre className="code-block">{curlCreate}</pre>
      </div>
      <div className="panel">
        <div className="panel-title"><SendIcon size={18} />Checking webhook signatures</div>
        <div className="panel-sub">Each request has <code>X-SupportDesk-Event</code>, <code>X-SupportDesk-Timestamp</code> and <code>X-SupportDesk-Signature</code> headers.</div>
        <pre className="code-block">{verify}</pre>
      </div>
    </>
  );
}
