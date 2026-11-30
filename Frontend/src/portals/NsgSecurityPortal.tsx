import React, { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import {
  Activity, AlertTriangle, ArrowDownToLine, Bell, Check, CircleAlert, Clock3,
  Database, FileClock, FileSearch, Fingerprint, KeyRound, LockKeyhole, Monitor,
  RefreshCw, Search, Server, Shield, ShieldAlert, ShieldCheck, Siren, Users,
  UserRoundCheck, X, Plus, ChevronRight, ExternalLink,
} from "lucide-react";
import { API_BASE_URL } from "../lib/apiBase";
import { AccountApprovalsQueue } from "./AccountApprovalsQueue";

type Row = Record<string, any>;
type Payload<T> = { data: T; total?: number; page?: number; totalPages?: number };

async function nsgApi<T>(path: string, method = "GET", body?: Row): Promise<T> {
  const token = localStorage.getItem("ahub_token");
  const response = await fetch(`${API_BASE_URL}/api/nsg${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "NSG request failed.");
  return result as T;
}

const sections: Record<string, { title: string; description: string }> = {
  overview: { title: "Security overview", description: "National security posture across the AHub platform." },
  authorization: { title: "Account authorization", description: "Review privileged national administrator requests and approval history." },
  events: { title: "Security events", description: "Monitor authentication, access and administrative security signals." },
  incidents: { title: "Incident management", description: "Investigate, assign, contain and resolve security incidents." },
  "audit-logs": { title: "Audit logs", description: "Read-only accountability records for privileged actions across AHub." },
  "access-control": { title: "Access control", description: "Review role assignments, account status and privilege boundaries." },
  sessions: { title: "Session management", description: "Inspect active sessions and revoke sessions suspected of compromise." },
  authentication: { title: "Authentication security", description: "Review login outcomes, MFA coverage and verification failures." },
  "system-health": { title: "System health", description: "Monitor API availability, database connectivity and operational indicators." },
  alerts: { title: "Security alerts", description: "Triage and acknowledge high-priority security notifications." },
  reports: { title: "Reports & compliance", description: "Generate a 30-day security and governance snapshot." },
  settings: { title: "Security policies", description: "Manage policy settings within the NSG governance authority." },
};

const severityClass: Record<string, string> = {
  critical: "border-rose-400/30 bg-rose-500/15 text-rose-200",
  high: "border-orange-400/30 bg-orange-500/15 text-orange-200",
  medium: "border-amber-400/30 bg-amber-500/15 text-amber-200",
  low: "border-sky-400/30 bg-sky-500/15 text-sky-200",
  info: "border-slate-500/30 bg-slate-500/15 text-slate-300",
};
const dateTime = (value?: string) => value ? new Date(value).toLocaleString() : "—";
const pretty = (value?: string) => String(value || "unknown").replace(/[._-]/g, " ").replace(/\b\w/g, c => c.toUpperCase());

function Badge({ value }: { value: string }) {
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${severityClass[value] || severityClass.info}`}>{pretty(value)}</span>;
}
function Metric({ label, value, detail, icon: Icon, tone = "blue" }: { label: string; value: number | string; detail: string; icon: React.ElementType; tone?: string }) {
  const tones: Record<string, string> = { blue: "bg-sky-400/10 text-sky-300", green: "bg-emerald-400/10 text-emerald-300", amber: "bg-amber-400/10 text-amber-300", rose: "bg-rose-400/10 text-rose-300", violet: "bg-violet-400/10 text-violet-300" };
  return <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 sm:p-5"><div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-slate-400">{label}</span><span className={`grid size-9 place-items-center rounded-xl ${tones[tone] || tones.blue}`}><Icon size={17}/></span></div><p className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">{value ?? "—"}</p><p className="mt-1 text-[11px] text-slate-500">{detail}</p></div>;
}
function Empty({ children = "No records to display." }: { children?: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-white/15 px-4 py-10 text-center text-sm text-slate-500">{children}</div>;
}
function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return <div className="overflow-x-auto rounded-xl border border-white/10"><table className="w-full min-w-[720px] text-left text-xs"><thead className="bg-white/5 text-[10px] uppercase tracking-wider text-slate-400"><tr>{headers.map(h => <th key={h} className="px-4 py-3 font-bold">{h}</th>)}</tr></thead><tbody className="divide-y divide-white/5">{children}</tbody></table></div>;
}
function Cell({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-middle text-slate-300 ${className}`}>{children}</td>;
}
function Panel({ title, subtitle, children, action }: { title: string; subtitle?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return <section className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 sm:p-5"><div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-bold text-white">{title}</h2>{subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}</div>{action}</div>{children}</section>;
}
function ActionButton({ children, onClick, danger = false, disabled = false }: { children: React.ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${danger ? "border-rose-400/20 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20" : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"}`}>{children}</button>;
}

export function NsgSecurityPortal() {
  const location = useLocation();
  const section = location.pathname.split("/")[2] || "overview";
  const current = sections[section] || sections.overview;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [overview, setOverview] = useState<Row>({});
  const [events, setEvents] = useState<Row[]>([]);
  const [incidents, setIncidents] = useState<Row[]>([]);
  const [auditLogs, setAuditLogs] = useState<Row[]>([]);
  const [users, setUsers] = useState<Row[]>([]);
  const [sessions, setSessions] = useState<Row[]>([]);
  const [alerts, setAlerts] = useState<Row[]>([]);
  const [policies, setPolicies] = useState<Row[]>([]);
  const [authentication, setAuthentication] = useState<Row>({});
  const [health, setHealth] = useState<Row>({});
  const [reports, setReports] = useState<Row>({});
  const [backups, setBackups] = useState<Row[]>([]);
  const [backupForm, setBackupForm] = useState(false);
  const [backupDraft, setBackupDraft] = useState({ provider: "Render / MongoDB Atlas", backupType: "database", status: "success", reference: "", note: "" });
  const [incidentForm, setIncidentForm] = useState(false);
  const [incidentDraft, setIncidentDraft] = useState({ title: "", description: "", category: "other", severity: "medium" });
  const [busyId, setBusyId] = useState("");

  const loadAll = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setRefreshing(true);
    setError("");
    const jobs = await Promise.allSettled([
      nsgApi<Payload<Row>>("/overview"),
      nsgApi<Payload<Row[]>>("/events?limit=100"),
      nsgApi<Payload<Row[]>>("/incidents?limit=100"),
      nsgApi<Payload<Row[]>>("/audit-logs?limit=100"),
      nsgApi<Payload<Row[]>>("/users?limit=100"),
      nsgApi<Payload<Row[]>>("/sessions?limit=100"),
      nsgApi<Payload<Row[]>>("/alerts?limit=100"),
      nsgApi<Payload<Row[]>>("/policies"),
      nsgApi<Payload<Row>>("/authentication"),
      nsgApi<Payload<Row>>("/system-health"),
      nsgApi<Payload<Row>>("/reports"),
      nsgApi<Payload<Row[]>>("/backups?limit=50"),
    ]);
    const setters = [
      (v: any) => setOverview(v.data || {}),
      (v: any) => setEvents(v.data || []),
      (v: any) => setIncidents(v.data || []),
      (v: any) => setAuditLogs(v.data || []),
      (v: any) => setUsers(v.data || []),
      (v: any) => setSessions(v.data || []),
      (v: any) => setAlerts(v.data || []),
      (v: any) => setPolicies(v.data || []),
      (v: any) => setAuthentication(v.data || {}),
      (v: any) => setHealth(v.data || {}),
      (v: any) => setReports(v.data || {}),
      (v: any) => setBackups(v.data || []),
    ];
    let failed = 0;
    jobs.forEach((job, index) => {
      if (job.status === "fulfilled") setters[index](job.value);
      else failed++;
    });
    if (failed === jobs.length) setError("The NSG API could not be reached. Check the backend deployment and sign in again.");
    else if (failed) setError(`${failed} security data source(s) could not be loaded. Some panels may be incomplete.`);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { void loadAll(); }, [loadAll]);

  const filteredUsers = useMemo(() => users.filter(user => [user.fullName, user.email, user.portal, user.status, user.phone].join(" ").toLowerCase().includes(query.toLowerCase())), [users, query]);
  const filteredEvents = useMemo(() => events.filter(item => [item.description, item.eventType, item.actorEmail, item.ipAddress, item.severity].join(" ").toLowerCase().includes(query.toLowerCase())), [events, query]);
  const filteredAudit = useMemo(() => auditLogs.filter(item => [item.action, item.resourceType, item.actorId?.fullName, item.actorId?.email].join(" ").toLowerCase().includes(query.toLowerCase())), [auditLogs, query]);

  const suspendUser = async (user: Row) => {
    const next = user.status === "suspended" ? "active" : "suspended";
    const reason = window.prompt(`Reason for changing ${user.fullName}'s account to ${next}:`);
    if (reason === null) return;
    setBusyId(String(user._id));
    try {
      await nsgApi(`/users/${user._id}/status`, "PATCH", { status: next, reason });
      await loadAll(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not update account."); }
    finally { setBusyId(""); }
  };
  const revokeSession = async (sessionId: string) => {
    if (!window.confirm("Revoke this session? The device will be signed out on its next API request.")) return;
    setBusyId(sessionId);
    try { await nsgApi(`/sessions/${encodeURIComponent(sessionId)}/revoke`, "POST", {}); await loadAll(true); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not revoke session."); }
    finally { setBusyId(""); }
  };
  const acknowledgeAlert = async (id: string) => {
    setBusyId(id);
    try { await nsgApi(`/alerts/${id}`, "PATCH", { status: "acknowledged" }); await loadAll(true); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not acknowledge alert."); }
    finally { setBusyId(""); }
  };
  const updateIncident = async (id: string, status: string) => {
    setBusyId(id);
    try { await nsgApi(`/incidents/${id}`, "PATCH", { status, note: `Status changed to ${status}.` }); await loadAll(true); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update incident."); }
    finally { setBusyId(""); }
  };
  const createIncident = async (e: FormEvent) => {
    e.preventDefault();
    setBusyId("create-incident");
    try {
      await nsgApi("/incidents", "POST", incidentDraft);
      setIncidentDraft({ title: "", description: "", category: "other", severity: "medium" });
      setIncidentForm(false);
      await loadAll(true);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create incident."); }
    finally { setBusyId(""); }
  };
  const togglePolicy = async (policy: Row) => {
    setBusyId(policy.key);
    try { await nsgApi(`/policies/${policy.key}`, "PATCH", { enabled: !policy.enabled }); await loadAll(true); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update policy."); }
    finally { setBusyId(""); }
  };
  const assignIncident = async (id: string, assignedTo: string) => {
    setBusyId(id);
    try { await nsgApi(`/incidents/${id}`, "PATCH", { assignedTo, note: "Investigator assignment updated." }); await loadAll(true); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not assign investigator."); }
    finally { setBusyId(""); }
  };
  const addIncidentEvidence = async (id: string) => {
    const label = window.prompt("Evidence label:");
    if (!label?.trim()) return;
    const reference = window.prompt("Evidence reference (URL, file ID or secure storage reference):");
    if (!reference?.trim()) return;
    setBusyId(id);
    try { await nsgApi(`/incidents/${id}`, "PATCH", { evidence: { label: label.trim(), reference: reference.trim() }, note: "Evidence reference added." }); await loadAll(true); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not add evidence."); }
    finally { setBusyId(""); }
  };
  const createBackupRecord = async (e: FormEvent) => {
    e.preventDefault();
    setBusyId("backup");
    try {
      await nsgApi("/backups", "POST", backupDraft);
      setBackupDraft({ provider: "Render / MongoDB Atlas", backupType: "database", status: "success", reference: "", note: "" });
      setBackupForm(false);
      await loadAll(true);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not record backup."); }
    finally { setBusyId(""); }
  };

  const exportAuditLogs = () => {
    const rows = [
      ["Action", "Resource type", "Resource id", "Actor", "Portal", "Outcome", "IP address", "Timestamp"],
      ...filteredAudit.map(item => [item.action, item.resourceType, item.resourceId, item.actorId?.email || item.actorId?.fullName || "Unknown", item.actorPortal, item.outcome, item.ipAddress, item.createdAt]),
    ];
    const csv = rows.map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "ahub-nsg-audit-trail.csv"; link.click();
    URL.revokeObjectURL(url);
  };
  const exportReport = () => {
    const rows = [
      ["Metric", "Value"],
      ["Total users", reports.totalUsers ?? 0],
      ["Suspended accounts", reports.suspendedAccounts ?? 0],
      ["Successful logins (30 days)", reports.successfulLogins ?? 0],
      ["Audit actions (30 days)", reports.auditActions ?? 0],
      ...((reports.eventsBySeverity || []) as Row[]).map(item => [`Events: ${item._id}`, item.count]),
      ...((reports.incidentsByStatus || []) as Row[]).map(item => [`Incidents: ${item._id}`, item.count]),
    ];
    const csv = rows.map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "ahub-nsg-security-report.csv"; link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <main className="min-h-[60vh] rounded-3xl bg-slate-950 p-8 text-slate-300"><div className="flex items-center gap-3"><RefreshCw className="animate-spin" size={18}/> Loading national security workspace…</div></main>;

  return (
    <main className="min-w-0 rounded-3xl bg-[#070d1a] p-3 text-slate-100 shadow-2xl sm:p-5 lg:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-400/15 bg-gradient-to-r from-[#101d33] to-[#0c1424] p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl border border-sky-300/20 bg-sky-400/10 text-sky-300"><ShieldCheck size={25}/></span>
          <div><p className="text-[10px] font-black uppercase tracking-[.22em] text-sky-300">AHub / National Security Governance</p><h1 className="mt-1 text-xl font-black tracking-tight text-white sm:text-2xl">{current.title}</h1><p className="mt-1 text-xs text-slate-400">{current.description}</p></div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-[10px] font-bold text-emerald-200 sm:inline-flex"><span className="size-2 rounded-full bg-emerald-400"/> NSG secured</span>
          <ActionButton onClick={() => void loadAll(true)}><RefreshCw size={14} className={refreshing ? "animate-spin" : ""}/> Refresh</ActionButton>
        </div>
      </div>
      {error && <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-xs text-amber-100"><AlertTriangle size={16} className="mt-0.5 shrink-0"/>{error}</div>}
      {["events", "audit-logs", "access-control", "sessions"].includes(section) && <div className="mb-4 flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-3 py-2"><Search size={16} className="text-slate-500"/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search records, users, actions or IP addresses…" className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-600"/></div>}

      {section === "overview" && <>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Metric label="Registered accounts" value={overview.users || 0} detail={`${overview.activeUsers || 0} active accounts`} icon={Users}/>
          <Metric label="Open incidents" value={overview.openIncidents || 0} detail={`${overview.criticalIncidents || 0} critical unresolved`} icon={Siren} tone="rose"/>
          <Metric label="Security events · 24h" value={overview.events24h || 0} detail={`${overview.failedLogins || 0} failed sign-ins`} icon={Activity} tone="amber"/>
          <Metric label="Active sessions" value={overview.activeSessions || 0} detail="Tracked authenticated sessions" icon={Monitor} tone="green"/>
          <Metric label="RAB approvals pending" value={overview.pendingRab || 0} detail="Waiting for national authorization" icon={UserRoundCheck} tone="violet"/>
          <Metric label="Unread alerts" value={overview.unreadAlerts || 0} detail="Require NSG attention" icon={Bell} tone="rose"/>
          <Metric label="Suspended accounts" value={overview.suspendedUsers || 0} detail="Accounts currently restricted" icon={LockKeyhole}/>
          <Metric label="Database status" value={overview.database === "connected" ? "Online" : "Offline"} detail={`API uptime ${Math.floor((overview.uptimeSeconds || 0) / 3600)}h`} icon={Database} tone={overview.database === "connected" ? "green" : "rose"}/>
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_1fr]">
          <Panel title="Latest security events" subtitle="Most recent events recorded by the AHub security service">
            {events.length ? <div className="space-y-2">{events.slice(0, 7).map(item => <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[.03] p-3"><div className="min-w-0"><p className="text-xs font-semibold text-white">{item.description}</p><p className="mt-1 text-[10px] text-slate-500">{item.actorEmail || "System"} · {dateTime(item.occurredAt)}</p></div><Badge value={item.severity}/></div>)}</div> : <Empty>No security events have been recorded yet.</Empty>}
          </Panel>
          <Panel title="Incident watchlist" subtitle="Unresolved security cases">
            {incidents.filter(i => !["resolved", "closed"].includes(i.status)).length ? <div className="space-y-2">{incidents.filter(i => !["resolved", "closed"].includes(i.status)).slice(0, 6).map(item => <div key={item._id} className="rounded-xl border border-white/5 bg-white/[.03] p-3"><div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-white">{item.title}</span><Badge value={item.severity}/></div><p className="mt-1 text-[10px] text-slate-500">{pretty(item.status)} · {dateTime(item.createdAt)}</p></div>)}</div> : <Empty>No unresolved incidents.</Empty>}
          </Panel>
        </div>
      </>}

      {section === "authorization" && <div className="rounded-2xl bg-white p-2 text-slate-900 sm:p-4"><div className="mb-3 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs text-blue-900"><ShieldCheck size={15} className="mr-2 inline"/> NSG is the national parent authority for RAB administrator accounts. Approval decisions are recorded in AHub's audit trail.</div><AccountApprovalsQueue portal="nsg"/></div>}

      {section === "events" && <Panel title="Security event stream" subtitle={`${filteredEvents.length} event(s) loaded · newest first`}>{filteredEvents.length ? <Table headers={["Event", "Severity", "Actor", "IP address", "Time"]}>{filteredEvents.map(item => <tr key={item._id}><Cell><div className="font-bold text-white">{pretty(item.eventType)}</div><div className="mt-1 max-w-sm text-[10px] text-slate-500">{item.description}</div></Cell><Cell><Badge value={item.severity}/></Cell><Cell>{item.actorEmail || "System"}<div className="text-[10px] text-slate-500">{item.actorPortal || "—"}</div></Cell><Cell>{item.ipAddress || "—"}</Cell><Cell>{dateTime(item.occurredAt)}</Cell></tr>)}</Table> : <Empty>No events match this search.</Empty>}</Panel>}

      {section === "incidents" && <div className="space-y-4">
        <Panel title="Incident register" subtitle="Create and track security investigations." action={<ActionButton onClick={() => setIncidentForm(v => !v)}><Plus size={14}/> New incident</ActionButton>}>
          {incidentForm && <form onSubmit={createIncident} className="mb-5 grid gap-3 rounded-xl border border-sky-400/20 bg-sky-400/5 p-4 sm:grid-cols-2">
            <label className="text-xs text-slate-300 sm:col-span-2">Incident title<input required maxLength={180} value={incidentDraft.title} onChange={e => setIncidentDraft({ ...incidentDraft, title: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none"/></label>
            <label className="text-xs text-slate-300 sm:col-span-2">Description<textarea required rows={3} value={incidentDraft.description} onChange={e => setIncidentDraft({ ...incidentDraft, description: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none"/></label>
            <label className="text-xs text-slate-300">Category<select value={incidentDraft.category} onChange={e => setIncidentDraft({ ...incidentDraft, category: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2.5 text-sm"><option value="other">Other</option><option value="account_compromise">Account compromise</option><option value="unauthorized_access">Unauthorized access</option><option value="data_integrity">Data integrity</option><option value="service_disruption">Service disruption</option><option value="policy_violation">Policy violation</option></select></label>
            <label className="text-xs text-slate-300">Severity<select value={incidentDraft.severity} onChange={e => setIncidentDraft({ ...incidentDraft, severity: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2.5 text-sm"><option>low</option><option>medium</option><option>high</option><option>critical</option></select></label>
            <div className="flex gap-2 sm:col-span-2"><button disabled={busyId === "create-incident"} className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-50">{busyId === "create-incident" ? "Saving…" : "Create incident"}</button><button type="button" onClick={() => setIncidentForm(false)} className="rounded-lg border border-white/10 px-4 py-2 text-xs">Cancel</button></div>
          </form>}
          {incidents.length ? <div className="space-y-3">{incidents.map(item => <div key={item._id} className="rounded-xl border border-white/10 bg-white/[.03] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-bold text-white">{item.title}</h3><Badge value={item.severity}/><Badge value={item.status}/></div><p className="mt-2 max-w-3xl text-xs leading-5 text-slate-400">{item.description}</p><p className="mt-2 text-[10px] text-slate-500">{pretty(item.category)} · Opened {dateTime(item.createdAt)} · Assigned: {item.assignedTo?.fullName || "Unassigned"}</p><div className="mt-3 flex flex-wrap gap-2">{(item.evidence || []).map((evidence: Row, index: number) => <a key={index} href={evidence.reference} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[10px] text-sky-300"><ExternalLink size={10}/>{evidence.label}</a>)}</div></div><div className="flex flex-wrap items-center gap-2"><select aria-label="Incident status" disabled={busyId === item._id} value={item.status} onChange={e => void updateIncident(item._id, e.target.value)} className="rounded-lg border border-white/10 bg-slate-950 px-2 py-2 text-xs"><option value="open">Open</option><option value="investigating">Investigating</option><option value="contained">Contained</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select><select aria-label="Assign investigator" disabled={busyId === item._id} value={item.assignedTo?._id || ""} onChange={e => e.target.value && void assignIncident(item._id, e.target.value)} className="max-w-40 rounded-lg border border-white/10 bg-slate-950 px-2 py-2 text-xs"><option value="">Assign investigator</option>{users.filter(user => user.portal === "nsg" && user.status === "active").map(user => <option key={user._id} value={user._id}>{user.fullName}</option>)}</select><ActionButton disabled={busyId === item._id} onClick={() => void addIncidentEvidence(item._id)}><Plus size={12}/> Evidence</ActionButton></div></div>{item.timeline?.length > 0 && <details className="mt-3 text-xs text-slate-400"><summary className="cursor-pointer font-semibold">Investigation timeline ({item.timeline.length})</summary><div className="mt-2 space-y-2">{item.timeline.map((step: Row, index: number) => <p key={index} className="border-l border-sky-400/30 pl-3">{pretty(step.action)} · {step.note} <span className="text-slate-600">{dateTime(step.createdAt)}</span></p>)}</div></details>}</div>)}</div> : <Empty>No incidents recorded. Open an incident when an investigation is required.</Empty>}
        </Panel>
      </div>}

      {section === "audit-logs" && <Panel title="Immutable audit history" subtitle={`${filteredAudit.length} audit record(s) loaded · records are read-only`} action={<ActionButton onClick={exportAuditLogs}><ArrowDownToLine size={14}/> Export audit trail</ActionButton>}>{filteredAudit.length ? <Table headers={["Action", "Resource", "Actor", "Outcome", "Timestamp"]}>{filteredAudit.map(item => <tr key={item._id}><Cell><span className="font-bold text-white">{pretty(item.action)}</span><div className="text-[10px] text-slate-500">{item.resourceId || "—"}</div></Cell><Cell>{item.resourceType}</Cell><Cell>{item.actorId?.fullName || item.actorId?.email || "Unknown"}<div className="text-[10px] text-slate-500">{item.actorPortal}</div></Cell><Cell><Badge value={item.outcome || "success"}/></Cell><Cell>{dateTime(item.createdAt)}</Cell></tr>)}</Table> : <Empty>No audit records match this search.</Empty>}<p className="mt-3 text-[10px] text-slate-500">Audit records have no edit or delete controls in this portal.</p></Panel>}

      {section === "access-control" && <div className="space-y-4">
        <Panel title="AHub role boundaries" subtitle="NSG monitors privileged roles but does not receive agricultural record-editing permissions.">
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{[{role:"NSG Security",scope:"National security governance",access:"Security monitoring, RAB authorization, session revocation",color:"text-sky-300"},{role:"RAB Admin",scope:"National agriculture",access:"National agricultural oversight and provincial approvals",color:"text-violet-300"},{role:"Province Vet",scope:"Assigned province",access:"District administration and regional oversight",color:"text-blue-300"},{role:"District Vet",scope:"Assigned district",access:"Sector oversight and district operations",color:"text-amber-300"},{role:"Sector Vet",scope:"Assigned sector",access:"Local field operations and farmer coordination",color:"text-emerald-300"},{role:"Farmer / Customer",scope:"Own account and permitted marketplace records",access:"Own production, orders, messages and profile",color:"text-slate-200"}].map(item => <div key={item.role} className="rounded-xl border border-white/10 bg-white/[.03] p-3"><p className={`text-xs font-black ${item.color}`}>{item.role}</p><p className="mt-1 text-[10px] text-slate-400">{item.scope}</p><p className="mt-2 text-[11px] leading-5 text-slate-300">{item.access}</p></div>)}</div>
        </Panel>
        <Panel title="Account directory" subtitle="Search users, review assigned regions and suspend compromised accounts."><Table headers={["Account", "Portal", "Region", "Status", "MFA", "Action"]}>{filteredUsers.map(user => <tr key={user._id}><Cell><b className="text-white">{user.fullName}</b><div className="text-[10px] text-slate-500">{user.email}</div></Cell><Cell>{pretty(user.portal)}</Cell><Cell>{[user.province,user.district,user.sector].filter(Boolean).join(" / ") || "National"}</Cell><Cell><Badge value={user.status === "active" ? "success" : user.status}/></Cell><Cell>{user.mfaEnabled ? "Enabled" : "Not enabled"}</Cell><Cell><ActionButton danger={user.status !== "suspended"} disabled={busyId === user._id || user.portal === "nsg"} onClick={() => void suspendUser(user)}>{user.status === "suspended" ? "Reactivate" : "Suspend"}</ActionButton></Cell></tr>)}</Table><p className="mt-3 text-[10px] text-slate-500">Password hashes and MFA secrets are never returned to this directory. NSG accounts are protected from self-suspension and last-administrator lockout.</p></Panel>
      </div>}

      {section === "sessions" && <Panel title="Authenticated sessions" subtitle="New sign-ins are tracked individually and can be revoked by NSG.">{sessions.length ? <Table headers={["User", "Portal", "Device / browser", "IP", "Last activity", "Expiry", "Status", "Action"]}>{sessions.map(item => <tr key={item._id}><Cell><b className="text-white">{item.userId?.fullName || "Unknown user"}</b><div className="text-[10px] text-slate-500">{item.userId?.email}</div></Cell><Cell>{pretty(item.portal)}</Cell><Cell className="max-w-56 truncate">{item.device || item.userAgent || "Unknown device"}</Cell><Cell>{item.ipAddress || "—"}</Cell><Cell>{dateTime(item.lastSeenAt)}</Cell><Cell>{dateTime(item.expiresAt)}</Cell><Cell><Badge value={item.status}/></Cell><Cell><ActionButton danger disabled={item.status !== "active" || busyId === item.sessionId} onClick={() => void revokeSession(item.sessionId)}><X size={12}/> Revoke</ActionButton></Cell></tr>)}</Table> : <Empty>No tracked sessions yet. New logins will appear here.</Empty>}</Panel>}

      {section === "authentication" && <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4"><Metric label="Successful logins" value={authentication.successful || 0} detail="Last 30 days" icon={ShieldCheck} tone="green"/><Metric label="Failed logins" value={authentication.failed || 0} detail="Last 30 days" icon={ShieldAlert} tone="rose"/><Metric label="MFA failures" value={authentication.mfaFailed || 0} detail="Last 30 days" icon={Fingerprint} tone="amber"/><Metric label="Official MFA accounts" value={authentication.mfaUsers || 0} detail="Accounts marked MFA-enabled" icon={KeyRound} tone="violet"/></div>
        <Panel title="Authentication activity" subtitle="Successful and failed login events"><Table headers={["Event", "Account", "Portal", "IP address", "Time"]}>{(authentication.latest || []).map((item: Row) => <tr key={item._id}><Cell><Badge value={item.eventType === "auth.login.success" ? "success" : "high"}/><div className="mt-1 text-[10px]">{pretty(item.eventType)}</div></Cell><Cell>{item.actorEmail || "Unknown"}</Cell><Cell>{item.actorPortal || "—"}</Cell><Cell>{item.ipAddress || "—"}</Cell><Cell>{dateTime(item.occurredAt)}</Cell></tr>)}</Table></Panel>
        <Panel title="Authentication controls" subtitle="Current enforcement and monitoring status"><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-white/10 p-3"><p className="text-xs font-bold text-white">Official portal MFA</p><p className="mt-1 text-[11px] text-slate-400">MFA is required for NSG, RAB, Province, District and Sector accounts. WhatsApp OTP transport: <b className={authentication.whatsappOtpEnabled ? "text-emerald-300" : "text-rose-300"}>{authentication.whatsappOtpEnabled ? "Enabled" : "Not configured"}</b>.</p>{!authentication.whatsappOtpEnabled && <p className="mt-2 text-[10px] text-rose-200">Official account sign-ins are blocked until WHATSAPP_ENABLED and the WhatsApp OTP service are configured on the backend.</p>}</div><div className="rounded-xl border border-white/10 p-3"><p className="text-xs font-bold text-white">Session invalidation</p><p className="mt-1 text-[11px] text-slate-400">Revoked sessions are rejected by authenticated API middleware. Account suspension invalidates the account token version.</p></div></div></Panel>
      </div>}

      {section === "system-health" && <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4"><Metric label="API" value={health.api || "—"} detail="Backend health response" icon={Server} tone="green"/><Metric label="Database" value={health.database || "—"} detail={`Connection state ${health.databaseState ?? "—"}`} icon={Database} tone={health.database === "connected" ? "green" : "rose"}/><Metric label="Active sessions" value={health.activeSessions || 0} detail="Not expired or revoked" icon={Monitor}/><Metric label="Open incidents" value={health.openIncidents || 0} detail="Require response" icon={Siren} tone="amber"/><Metric label="API error rate · 24h" value={`${health.errorRate24h ?? 0}%`} detail={`${health.failedOperations24h || 0} HTTP 5xx responses of ${health.requests24h || 0} requests`} icon={AlertTriangle} tone="rose"/><Metric label="Access denials · 24h" value={health.accessDenials24h || 0} detail="HTTP 401 / 403 responses" icon={ShieldAlert} tone="amber"/></div>
        <Panel title="Infrastructure diagnostics" subtitle="Runtime and service indicators"><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-white/[.03] p-3"><p className="text-[10px] uppercase text-slate-500">Node runtime</p><p className="mt-1 text-sm font-bold text-white">{health.nodeVersion || "—"}</p></div><div className="rounded-xl bg-white/[.03] p-3"><p className="text-[10px] uppercase text-slate-500">Environment</p><p className="mt-1 text-sm font-bold text-white">{health.environment || "—"}</p></div><div className="rounded-xl bg-white/[.03] p-3"><p className="text-[10px] uppercase text-slate-500">Process uptime</p><p className="mt-1 text-sm font-bold text-white">{Math.floor((health.uptimeSeconds || 0) / 3600)}h {Math.floor(((health.uptimeSeconds || 0) % 3600) / 60)}m</p></div><div className="rounded-xl bg-white/[.03] p-3"><p className="text-[10px] uppercase text-slate-500">Last checked</p><p className="mt-1 text-sm font-bold text-white">{dateTime(health.checkedAt)}</p></div></div></Panel>
        <Panel title="Backup status & history" subtitle="Operator-reported backup records. This log does not independently verify Render or MongoDB Atlas backup completion." action={<ActionButton onClick={() => setBackupForm(v => !v)}><Plus size={14}/> Record backup</ActionButton>}>
          <div className="mb-3 flex flex-wrap items-center gap-2"><Badge value={health.backupStatus || "not_recorded"}/><span className="text-[10px] text-slate-500">Latest record: {dateTime(health.latestBackup?.createdAt)}</span></div>
          {backupForm && <form onSubmit={createBackupRecord} className="mb-4 grid gap-3 rounded-xl border border-sky-400/20 bg-sky-400/5 p-3 sm:grid-cols-2">
            <label className="text-xs text-slate-300">Provider / storage location<input required value={backupDraft.provider} onChange={e => setBackupDraft({ ...backupDraft, provider: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm"/></label>
            <label className="text-xs text-slate-300">Backup type<select value={backupDraft.backupType} onChange={e => setBackupDraft({ ...backupDraft, backupType: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm"><option value="database">Database</option><option value="files">Files</option><option value="full">Full backup</option></select></label>
            <label className="text-xs text-slate-300">Status<select value={backupDraft.status} onChange={e => setBackupDraft({ ...backupDraft, status: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm"><option value="running">Running</option><option value="success">Successful</option><option value="failed">Failed</option></select></label>
            <label className="text-xs text-slate-300">Backup reference / URL<input value={backupDraft.reference} onChange={e => setBackupDraft({ ...backupDraft, reference: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm"/></label>
            <label className="text-xs text-slate-300 sm:col-span-2">Notes<textarea rows={2} value={backupDraft.note} onChange={e => setBackupDraft({ ...backupDraft, note: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm"/></label>
            <div className="flex gap-2 sm:col-span-2"><button disabled={busyId === "backup"} className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-50">{busyId === "backup" ? "Saving…" : "Save backup record"}</button><button type="button" onClick={() => setBackupForm(false)} className="rounded-lg border border-white/10 px-4 py-2 text-xs">Cancel</button></div>
          </form>}
          {backups.length ? <Table headers={["Provider", "Type", "Status", "Reference", "Reported by", "Date"]}>{backups.map(item => <tr key={item._id}><Cell><b className="text-white">{item.provider}</b><div className="text-[10px] text-slate-500">{item.note}</div></Cell><Cell>{pretty(item.backupType)}</Cell><Cell><Badge value={item.status}/></Cell><Cell>{item.reference ? <a className="text-sky-300 underline" href={item.reference} target="_blank" rel="noreferrer">Open reference</a> : "—"}</Cell><Cell>{item.reportedBy?.fullName || "—"}</Cell><Cell>{dateTime(item.createdAt)}</Cell></tr>)}</Table> : <Empty>No backup records have been reported yet.</Empty>}
        </Panel>
        <Panel title="Background job health" subtitle="Execution status reported by the backend process."><Table headers={["Job", "Status", "Last started", "Last completed", "Runs", "Failures", "Last error"]}>{(health.backgroundJobs || []).map((job: Row) => <tr key={job.key}><Cell><b className="text-white">{job.name}</b><div className="text-[10px] text-slate-500">{job.key}</div></Cell><Cell><Badge value={job.status}/></Cell><Cell>{dateTime(job.lastStartedAt)}</Cell><Cell>{dateTime(job.lastCompletedAt)}</Cell><Cell>{job.runCount || 0}</Cell><Cell>{job.failureCount || 0}</Cell><Cell className="max-w-64 truncate text-rose-200">{job.lastError || "—"}</Cell></tr>)}</Table>{!(health.backgroundJobs || []).length && <Empty>Background job health will appear after the backend jobs run.</Empty>}</Panel>
      </div>}

      {section === "alerts" && <Panel title="Alert centre" subtitle="Acknowledge alerts after reviewing the event or incident that generated them.">{alerts.length ? <div className="space-y-2">{alerts.map(item => <div key={item._id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[.03] p-4"><div className="flex min-w-0 gap-3"><span className="mt-0.5 text-amber-300"><Bell size={17}/></span><div><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-white">{item.title}</b><Badge value={item.severity}/><Badge value={item.status}/></div><p className="mt-1 text-xs text-slate-400">{item.message}</p><p className="mt-2 text-[10px] text-slate-600">{pretty(item.source)} · {dateTime(item.createdAt)}</p></div></div>{item.status !== "acknowledged" && <ActionButton disabled={busyId === item._id} onClick={() => void acknowledgeAlert(item._id)}><Check size={13}/> Acknowledge</ActionButton>}</div>)}</div> : <Empty>No security alerts. The alert centre is clear.</Empty>}</Panel>}

      {section === "reports" && <div className="space-y-4"><Panel title="30-day security report" subtitle={`Generated ${dateTime(reports.generatedAt)}`} action={<ActionButton onClick={exportReport}><ArrowDownToLine size={14}/> Export CSV</ActionButton>}><div className="grid grid-cols-2 gap-3 sm:grid-cols-3"><Metric label="Total users" value={reports.totalUsers || 0} detail="All registered accounts" icon={Users}/><Metric label="Successful logins" value={reports.successfulLogins || 0} detail="Last 30 days" icon={ShieldCheck} tone="green"/><Metric label="Audit actions" value={reports.auditActions || 0} detail="Last 30 days" icon={FileClock}/><Metric label="Suspended accounts" value={reports.suspendedAccounts || 0} detail="Current status" icon={LockKeyhole} tone="amber"/></div></Panel><Panel title="Events by severity">{(reports.eventsBySeverity || []).length ? <div className="space-y-3">{reports.eventsBySeverity.map((item: Row) => <div key={item._id}><div className="mb-1 flex justify-between text-xs"><span className="text-slate-300">{pretty(item._id)}</span><b className="text-white">{item.count}</b></div><div className="h-2 overflow-hidden rounded-full bg-white/5"><div className="h-full rounded-full bg-sky-400" style={{width:`${Math.min(100, item.count / Math.max(1, ...reports.eventsBySeverity.map((x: Row) => x.count)) * 100)}%`}}/></div></div>)}</div> : <Empty>No events in this reporting period.</Empty>}</Panel></div>}

      {section === "settings" && <Panel title="Security policy register" subtitle="Policy switches are recorded in the audit trail. Changes here manage governance configuration; they do not override hard-coded backend authorization checks.">{policies.length ? <div className="space-y-3">{policies.map(policy => <div key={policy.key} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[.03] p-4"><div className="min-w-0 flex-1"><p className="text-sm font-bold text-white">{policy.name}</p><p className="mt-1 text-xs text-slate-400">{policy.description}</p><p className="mt-2 text-[10px] text-slate-600">Policy key: {policy.key} · Updated {dateTime(policy.updatedAt)}</p></div><button disabled={busyId === policy.key} onClick={() => void togglePolicy(policy)} className={`rounded-lg border px-3 py-2 text-xs font-bold ${policy.enabled ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-200" : "border-slate-500/20 bg-slate-500/10 text-slate-300"}`}>{busyId === policy.key ? "Saving…" : policy.enabled ? "Enabled" : "Disabled"}</button></div>)}</div> : <Empty>Policy records are being initialized by the backend.</Empty>}</Panel>}

      {!sections[section] && <Panel title="Page not found"><Empty>Choose a section from the NSG navigation.</Empty></Panel>}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-[10px] text-slate-600"><span className="inline-flex items-center gap-1.5"><Shield size={12}/> NSG privileged workspace · backend-enforced authorization</span><span>Data refreshed {new Date().toLocaleTimeString()}</span></div>
    </main>
  );
}
