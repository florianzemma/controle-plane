"use client";
import { useEffect, useState } from "react";
import { api, type DailyView } from "../../../src/lib/api";
import type { PullRequest, Ticket } from "@cockpit/shared";
import DetailDrawer, { type DrawerItem } from "../../../src/components/DetailDrawer";

const T = {
  surface: "#ffffff", border: "#ecedf1", text: "#14151b", text2: "#62656f",
  text3: "#9296a1", indigo: "#6366f1", indigoBg: "#eef0fe", green: "#15a34a",
  red: "#e5484d", amber: "#d97706",
};

function ciColor(status: string | null) {
  if (status === "success") return { color: "#15a34a", bg: "#e7f6ec", label: "CI verte" };
  if (status === "failed") return { color: "#e5484d", bg: "#fdeced", label: "CI cassée" };
  if (status === "running") return { color: "#d97706", bg: "#fdf2e0", label: "CI en cours" };
  return null;
}

function MrCard({ mr, onOpen }: { mr: PullRequest; onOpen: () => void }) {
  const ci = ciColor(mr.pipeline_status);
  return (
    <div onClick={onOpen} style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 15, padding: 14, cursor: "pointer", boxShadow: "0 1px 2px rgba(16,18,28,.04)", animation: "helmFade .35s ease backwards" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9 }}>
        <span style={{ fontSize: 10.5, fontWeight: 600, color: "#4f46e5", background: T.indigoBg, padding: "3px 8px", borderRadius: 7 }}>MR</span>
        <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3 }}>{mr.repo_id}</span>
        <span style={{ flex: 1 }} />
        {ci && <span style={{ width: 9, height: 9, borderRadius: "50%", background: ci.color, flexShrink: 0 }} title={ci.label} />}
      </div>
      <div style={{ fontSize: 13.5, fontWeight: 550, color: "#22242b", lineHeight: 1.45 }}>{mr.title}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 5, fontFamily: "var(--font-geist-mono)", fontSize: 11, color: "#7e818b", background: "#f4f5f7", padding: "3px 8px", borderRadius: 7 }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, opacity: 0.7 }}><circle cx="6" cy="6" r="2.4" stroke="currentColor" strokeWidth="1.8"/><circle cx="6" cy="18" r="2.4" stroke="currentColor" strokeWidth="1.8"/><circle cx="18" cy="8" r="2.4" stroke="currentColor" strokeWidth="1.8"/><path d="M6 8.4V15.6M8.4 6.2H14a2 2 0 012 2v1.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{mr.source_branch}</span>
        </span>
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 11.5, color: T.text3 }}>{new Date(mr.updated_at).toLocaleTimeString("fr", { hour: "2-digit", minute: "2-digit" })}</span>
      </div>
    </div>
  );
}

function TicketCard({ ticket, onOpen }: { ticket: Ticket; onOpen: () => void }) {
  const priorityColor: Record<string, string> = { highest: "#e5484d", high: "#d97706", medium: "#6366f1", low: "#15a34a", lowest: "#9296a1" };
  return (
    <div onClick={onOpen} style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 15, padding: 14, cursor: "pointer", boxShadow: "0 1px 2px rgba(16,18,28,.04)", animation: "helmFade .35s ease backwards" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9 }}>
        <span style={{ fontSize: 10.5, fontWeight: 600, color: "#62656f", background: "#f0f1f4", padding: "3px 8px", borderRadius: 7 }}>TICKET</span>
        <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3 }}>{ticket.provider_key}</span>
        <span style={{ flex: 1 }} />
        <span style={{ width: 9, height: 9, borderRadius: "50%", background: priorityColor[ticket.priority] ?? "#9296a1", flexShrink: 0 }} title={ticket.priority} />
      </div>
      <div style={{ fontSize: 13.5, fontWeight: 550, color: "#22242b", lineHeight: 1.45 }}>{ticket.title}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12 }}>
        <span style={{ fontSize: 11, color: T.text3, background: "#f4f5f7", padding: "3px 8px", borderRadius: 7 }}>{ticket.status}</span>
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 11.5, color: T.text3 }}>{ticket.priority}</span>
      </div>
    </div>
  );
}

function CiFailCard({ mr, onOpen }: { mr: PullRequest; onOpen: () => void }) {
  return (
    <div onClick={onOpen} style={{ background: T.surface, border: `1px solid #fdeced`, borderRadius: 15, padding: 14, cursor: "pointer", boxShadow: "0 1px 2px rgba(16,18,28,.04)", animation: "helmFade .35s ease backwards" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9 }}>
        <span style={{ fontSize: 10.5, fontWeight: 600, color: "#dc2626", background: "#fdeced", padding: "3px 8px", borderRadius: 7 }}>CI</span>
        <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3 }}>{mr.repo_id}</span>
        <span style={{ flex: 1 }} />
        <span style={{ width: 9, height: 9, borderRadius: "50%", background: "#e5484d", flexShrink: 0 }} />
      </div>
      <div style={{ fontSize: 13.5, fontWeight: 550, color: "#22242b", lineHeight: 1.45 }}>{mr.title}</div>
      <div style={{ marginTop: 12, fontSize: 11, color: "#e5484d", fontFamily: "var(--font-geist-mono)" }}>CI cassée · {mr.source_branch}</div>
    </div>
  );
}

type ColDef = { title: string; color: string; items: React.ReactNode[] };

export default function DailyPage() {
  const [data, setData] = useState<DailyView | null>(null);
  const [view, setView] = useState<"columns" | "feed">("columns");
  const [drawer, setDrawer] = useState<DrawerItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.daily().then(setData).catch(console.error).finally(() => setLoading(false));
    const id = setInterval(() => api.daily().then(setData).catch(console.error), 30_000);
    return () => clearInterval(id);
  }, []);

  const urgentCount = (data?.ci_failures.length ?? 0);
  const ambientCount = (data?.mrs_to_review.length ?? 0) + (data?.tickets.length ?? 0);

  const cols: ColDef[] = [
    {
      title: "CI en échec", color: "#e5484d",
      items: (data?.ci_failures ?? []).map((mr) => <CiFailCard key={mr.id} mr={mr} onOpen={() => setDrawer({ kind: "ci_failure", id: mr.id, title: mr.title, repo: mr.repo_id, ref: mr.source_branch, ticket_id: mr.id, context: `CI failure on ${mr.source_branch}. Pipeline status: ${mr.pipeline_status}. Branch: ${mr.source_branch} → ${mr.target_branch}.` })} />),
    },
    {
      title: "Merge requests", color: "#6366f1",
      items: (data?.mrs_to_review ?? []).map((mr) => <MrCard key={mr.id} mr={mr} onOpen={() => setDrawer({ kind: "mr_review", id: mr.id, title: mr.title, repo: mr.repo_id, ref: mr.source_branch, ticket_id: `MR-${mr.provider_iid}`, context: `Review MR: ${mr.title}. Branch: ${mr.source_branch} → ${mr.target_branch}. Author: ${mr.author}.` })} />),
    },
    {
      title: "Tickets", color: "#8b5cf6",
      items: (data?.tickets ?? []).map((t) => <TicketCard key={t.id} ticket={t} onOpen={() => setDrawer({ kind: "ticket", id: t.id, title: t.title, repo: t.workspace_id, ref: t.provider_key, ticket_id: t.provider_key, context: `${t.title}\n\n${t.description}\n\nStatus: ${t.status}\nPriority: ${t.priority}` })} />),
    },
    {
      title: "Sessions actives", color: "#15a34a",
      items: (data?.active_sessions ?? []).map((s) => (
        <div key={s.id} style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 15, padding: 14, boxShadow: "0 1px 2px rgba(16,18,28,.04)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#6366f1", animation: "helmPulse 1.6s ease-in-out infinite", flexShrink: 0 }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: T.text }}>{s.session_name}</span>
          </div>
          <div style={{ fontSize: 11.5, color: T.text2 }}>{s.ticket_id}</div>
          {s.output_excerpt && <div style={{ marginTop: 8, fontFamily: "var(--font-geist-mono)", fontSize: 10.5, color: T.text3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.output_excerpt}</div>}
        </div>
      )),
    },
  ];

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Header */}
      <div style={{ flex: "none", display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "26px 30px 18px" }}>
        <div>
          <h1 style={{ fontSize: 25, fontWeight: 600, letterSpacing: "-0.025em", color: T.text }}>Bonjour</h1>
          <p style={{ marginTop: 7, fontSize: 14, color: T.text2 }}>
            {loading ? "Chargement…" : `${urgentCount} CI en échec · ${ambientCount} éléments en cours`}
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 13, padding: "9px 15px", background: T.surface, border: `1px solid ${T.border}`, borderRadius: 13, boxShadow: "0 1px 2px rgba(16,18,28,.04)" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", lineHeight: 1 }}>
              <span style={{ fontSize: 19, fontWeight: 600, color: T.text, letterSpacing: "-0.02em" }}>{urgentCount}</span>
              <span style={{ fontSize: 10.5, color: T.text3, marginTop: 4, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 550 }}>urgent</span>
            </div>
            <div style={{ width: 1, height: 26, background: T.border }} />
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", lineHeight: 1 }}>
              <span style={{ fontSize: 19, fontWeight: 600, color: T.text2, letterSpacing: "-0.02em" }}>{ambientCount}</span>
              <span style={{ fontSize: 10.5, color: T.text3, marginTop: 4, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 550 }}>ambiant</span>
            </div>
          </div>
          <div style={{ display: "flex", background: "#eceef1", borderRadius: 11, padding: 3, gap: 3 }}>
            {(["columns", "feed"] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} style={{ height: 30, padding: "0 13px", border: "none", borderRadius: 8, background: view === v ? T.surface : "transparent", color: view === v ? T.text : T.text2, fontSize: 12.5, fontWeight: 550, cursor: "pointer", boxShadow: view === v ? "0 1px 3px rgba(16,18,28,.08)" : "none" }}>
                {v === "columns" ? "Colonnes" : "Flux"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Columns view */}
      {view === "columns" && (
        <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, padding: "6px 30px 30px", overflow: "hidden" }}>
          {cols.map((col) => (
            <div key={col.title} style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
              <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 9, padding: "4px 4px 13px" }}>
                <span style={{ width: 9, height: 9, borderRadius: 3, background: col.color, flexShrink: 0 }} />
                <span style={{ fontSize: 13, fontWeight: 600, color: "#3b3e47", letterSpacing: "-0.01em" }}>{col.title}</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: T.text3, background: "#eceef1", padding: "0 7px", borderRadius: 7, lineHeight: "19px" }}>{col.items.length}</span>
              </div>
              <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: 2, display: "flex", flexDirection: "column", gap: 11 }}>
                {col.items.length === 0 && !loading && (
                  <div style={{ textAlign: "center", padding: "32px 16px", color: T.text3, fontSize: 12.5 }}>Aucun élément</div>
                )}
                {col.items}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Feed view */}
      {view === "feed" && (
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
          <div style={{ maxWidth: 820, margin: "0 auto", padding: "14px 30px 48px" }}>
            {[
              { title: "CI en échec", count: data?.ci_failures.length ?? 0, items: data?.ci_failures ?? [], kind: "ci_failure" as const },
              { title: "Merge requests", count: data?.mrs_to_review.length ?? 0, items: data?.mrs_to_review ?? [], kind: "mr_review" as const },
            ].map((section) => section.items.length > 0 && (
              <div key={section.title} style={{ marginBottom: 32 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 11, marginBottom: 13 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color: T.text, letterSpacing: "-0.01em" }}>{section.title}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: T.text3, background: "#eceef1", padding: "1px 8px", borderRadius: 7 }}>{section.count}</span>
                  <div style={{ flex: 1, height: 1, background: T.border }} />
                </div>
                {section.items.map((mr) => {
                  const ci = ciColor((mr as PullRequest).pipeline_status);
                  return (
                    <div key={(mr as PullRequest).id} onClick={() => setDrawer({ kind: section.kind, id: (mr as PullRequest).id, title: (mr as PullRequest).title, repo: (mr as PullRequest).repo_id, ref: (mr as PullRequest).source_branch, ticket_id: `MR-${(mr as PullRequest).provider_iid}`, context: `${(mr as PullRequest).title}\nBranch: ${(mr as PullRequest).source_branch}` })} style={{ display: "flex", alignItems: "center", gap: 15, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 16, padding: "15px 17px", cursor: "pointer", boxShadow: "0 1px 2px rgba(16,18,28,.04)", marginBottom: 10, animation: "helmFade .35s ease backwards" }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 4 }}>
                          <span style={{ fontSize: 10.5, fontWeight: 600, color: "#dc2626", background: "#fdeced", padding: "3px 8px", borderRadius: 7 }}>{section.kind === "ci_failure" ? "CI" : "MR"}</span>
                          <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3 }}>{(mr as PullRequest).repo_id}</span>
                        </div>
                        <div style={{ fontSize: 14, fontWeight: 550, color: "#1c1d24", lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{(mr as PullRequest).title}</div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 13, flexShrink: 0 }}>
                        {ci && <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, fontWeight: 550, color: ci.color, background: ci.bg, padding: "4px 9px", borderRadius: 8 }}>
                          <span style={{ width: 7, height: 7, borderRadius: "50%", background: ci.color }} />
                          {ci.label}
                        </span>}
                        <button style={{ height: 34, padding: "0 14px", borderRadius: 10, border: "none", background: T.indigoBg, color: "#4f46e5", fontSize: 12.5, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 7 }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M5 4l14 8-14 8V4z" fill="currentColor" /></svg>Session
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
            {/* Tickets */}
            {(data?.tickets.length ?? 0) > 0 && (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 11, marginBottom: 13 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color: T.text2, letterSpacing: "-0.01em" }}>Tickets assignés</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: T.text3, background: "#eceef1", padding: "1px 8px", borderRadius: 7 }}>{data?.tickets.length}</span>
                  <div style={{ flex: 1, height: 1, background: T.border }} />
                </div>
                {(data?.tickets ?? []).map((t) => (
                  <div key={t.id} onClick={() => setDrawer({ kind: "ticket", id: t.id, title: t.title, repo: t.workspace_id, ref: t.provider_key, ticket_id: t.provider_key, context: `${t.title}\n\n${t.description}` })} style={{ display: "flex", alignItems: "center", gap: 13, background: T.surface, border: `1px solid #f0f1f4`, borderRadius: 13, padding: "12px 16px", cursor: "pointer", marginBottom: 8, animation: "helmFade .35s ease backwards" }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#8b5cf6", flexShrink: 0 }} />
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: "#62656f", background: "#f0f1f4", padding: "3px 8px", borderRadius: 7, flexShrink: 0 }}>{t.provider_key}</span>
                    <span style={{ fontSize: 13.5, color: "#3b3e47", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</span>
                    <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3, flexShrink: 0 }}>{t.priority}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {drawer && <DetailDrawer item={drawer} onClose={() => setDrawer(null)} />}
    </div>
  );
}
