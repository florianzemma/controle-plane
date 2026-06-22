"use client";
import { useEffect, useState } from "react";
import { api, type CockpitView } from "../../../src/lib/api";
import type { PullRequest, Ticket } from "@cockpit/shared";
import DetailDrawer, { type DrawerItem } from "../../../src/components/DetailDrawer";

const T = {
  surface: "#ffffff", border: "#ecedf1", text: "#14151b", text2: "#62656f",
  text3: "#9296a1", indigo: "#6366f1", indigoBg: "#eef0fe",
  green: "#15a34a", red: "#e5484d", amber: "#d97706",
};

const LAUNCHER_TOKEN = process.env.NEXT_PUBLIC_LAUNCHER_TOKEN ?? "dev-token";

async function launchClaude(repo: string, branch: string, ticket: string): Promise<void> {
  await fetch("http://localhost:3002/launch", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${LAUNCHER_TOKEN}` },
    body: JSON.stringify({ repo, branch, ticket }),
  });
}

function mrToDrawer(mr: PullRequest, kind: DrawerItem["kind"]): DrawerItem {
  return { kind, id: mr.id, title: mr.title, repo: mr.repo_id, branch: mr.source_branch, ticket_key: `MR-${mr.provider_iid}`, web_url: mr.web_url };
}

function ticketToDrawer(t: Ticket): DrawerItem {
  return { kind: "ticket", id: t.id, title: t.title, repo: t.workspace_id, branch: t.provider_key, ticket_key: t.provider_key, web_url: t.web_url };
}

// ── CI badge ──────────────────────────────────────────────────────────────────
function CiBadge({ status }: { status: string | null }) {
  if (!status || status === "success") return null;
  const cfg: Record<string, { label: string; color: string; bg: string }> = {
    failed:  { label: "CI cassée",   color: "#e5484d", bg: "#fdeced" },
    running: { label: "CI en cours", color: "#d97706", bg: "#fdf2e0" },
    pending: { label: "En attente",  color: "#9296a1", bg: "#f0f1f4" },
  };
  const c = cfg[status] ?? cfg["pending"]!;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 600, color: c.color, background: c.bg, padding: "2px 8px", borderRadius: 7 }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.color }} />
      {c.label}
    </span>
  );
}

// ── Launch button ─────────────────────────────────────────────────────────────
function LaunchBtn({ repo, branch, ticket }: { repo: string; branch: string; ticket: string }) {
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setState("loading");
    launchClaude(repo, branch, ticket)
      .then(() => setState("done"))
      .catch(() => setState("idle"));
  };

  if (state === "done") {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, color: T.green, background: "#e7f6ec", padding: "5px 12px", borderRadius: 9 }}>
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: T.green }} />
        Lancé
      </span>
    );
  }

  return (
    <button
      onClick={handleClick}
      disabled={state === "loading"}
      style={{ display: "inline-flex", alignItems: "center", gap: 7, height: 30, padding: "0 13px", border: "none", borderRadius: 9, background: state === "loading" ? "#eceef1" : T.indigoBg, color: state === "loading" ? T.text3 : T.indigo, fontSize: 12, fontWeight: 600, cursor: state === "loading" ? "default" : "pointer", flexShrink: 0 }}
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M5 4l14 8-14 8V4z" fill="currentColor" /></svg>
      {state === "loading" ? "…" : "Lancer"}
    </button>
  );
}

// ── MR row ────────────────────────────────────────────────────────────────────
function MrRow({ mr, onOpen, kind }: { mr: PullRequest; onOpen: () => void; kind: DrawerItem["kind"] }) {
  return (
    <div onClick={onOpen} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 16px", borderBottom: `1px solid ${T.border}`, cursor: "pointer", transition: "background .12s" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#fafafa")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11.5, fontWeight: 600, color: T.indigo, background: T.indigoBg, padding: "2px 7px", borderRadius: 6, flexShrink: 0 }}>
        !{mr.provider_iid}
      </span>
      <span style={{ fontSize: 13.5, color: T.text, fontWeight: 500, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{mr.title}</span>
      <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3, flexShrink: 0 }}>{mr.repo_id}</span>
      <CiBadge status={mr.pipeline_status} />
      <LaunchBtn repo={mr.repo_id} branch={mr.source_branch} ticket={`MR-${mr.provider_iid}`} />
    </div>
  );
}

// ── Ticket row ────────────────────────────────────────────────────────────────
function TicketRow({ ticket, onOpen }: { ticket: Ticket; onOpen: () => void }) {
  const priorityColor: Record<string, string> = {
    highest: "#e5484d", high: "#d97706", medium: T.indigo, low: T.green, lowest: T.text3,
  };
  return (
    <div onClick={onOpen} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 16px", borderBottom: `1px solid ${T.border}`, cursor: "pointer" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#fafafa")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11.5, fontWeight: 600, color: T.text2, background: "#f0f1f4", padding: "2px 7px", borderRadius: 6, flexShrink: 0 }}>
        {ticket.provider_key}
      </span>
      <span style={{ fontSize: 13.5, color: T.text, fontWeight: 500, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ticket.title}</span>
      <span style={{ fontSize: 11.5, color: T.text3, flexShrink: 0 }}>{ticket.status}</span>
      <span style={{ width: 8, height: 8, borderRadius: "50%", background: priorityColor[ticket.priority] ?? T.text3, flexShrink: 0 }} title={ticket.priority} />
      <LaunchBtn repo={ticket.workspace_id} branch={ticket.provider_key} ticket={ticket.provider_key} />
    </div>
  );
}

// ── Pipeline cassé row ────────────────────────────────────────────────────────
function PipelineRow({ mr, onOpen }: { mr: PullRequest; onOpen: () => void }) {
  return (
    <div onClick={onOpen} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 16px", borderBottom: `1px solid ${T.border}`, cursor: "pointer" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#fffbfb")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <span style={{ width: 8, height: 8, borderRadius: "50%", background: T.red, flexShrink: 0, animation: "helmPulse 1.8s ease-in-out infinite" }} />
      <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 12, color: T.red, fontWeight: 600, flexShrink: 0 }}>{mr.source_branch}</span>
      <span style={{ fontSize: 13.5, color: T.text, fontWeight: 500, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{mr.title}</span>
      <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3, flexShrink: 0 }}>{mr.repo_id}</span>
      <LaunchBtn repo={mr.repo_id} branch={mr.source_branch} ticket={`MR-${mr.provider_iid}`} />
    </div>
  );
}

// ── Section ───────────────────────────────────────────────────────────────────
function Section({ title, color, count, children }: { title: string; color: string; count: number; children: React.ReactNode }) {
  if (count === 0) return null;
  return (
    <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 16, overflow: "hidden", boxShadow: "0 1px 3px rgba(16,18,28,.04)", animation: "helmFade .3s ease backwards" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "13px 16px", borderBottom: `1px solid ${T.border}` }}>
        <span style={{ width: 9, height: 9, borderRadius: 3, background: color, flexShrink: 0 }} />
        <span style={{ fontSize: 13, fontWeight: 650, color: T.text, letterSpacing: "-0.01em" }}>{title}</span>
        <span style={{ fontSize: 11.5, fontWeight: 600, color: T.text3, background: "#eceef1", padding: "1px 8px", borderRadius: 7 }}>{count}</span>
      </div>
      {children}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function DailyPage() {
  const [data, setData] = useState<CockpitView | null>(null);
  const [drawer, setDrawer] = useState<DrawerItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    const fetch = () =>
      api.view().then((d) => { setData(d); setLastUpdated(new Date()); }).catch(console.error);

    fetch().finally(() => setLoading(false));
    const id = setInterval(fetch, 30_000);
    return () => clearInterval(id);
  }, []);

  const totalItems =
    (data?.myMrs.length ?? 0) +
    (data?.pendingReview.length ?? 0) +
    (data?.myTickets.length ?? 0) +
    (data?.brokenPipelines.length ?? 0);

  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "28px 24px 48px" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 650, letterSpacing: "-0.025em", color: T.text }}>Vue d'ensemble</h1>
            <p style={{ marginTop: 5, fontSize: 13, color: T.text3 }}>
              {loading
                ? "Chargement…"
                : lastUpdated
                ? `${totalItems} élément${totalItems > 1 ? "s" : ""} · mis à jour ${lastUpdated.toLocaleTimeString("fr", { hour: "2-digit", minute: "2-digit" })}`
                : "Aucun élément"}
            </p>
          </div>
          {(data?.brokenPipelines.length ?? 0) > 0 && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "7px 14px", background: "#fdeced", border: "1px solid #fbc9cb", borderRadius: 11 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: T.red, animation: "helmPulse 1.6s ease-in-out infinite" }} />
              <span style={{ fontSize: 13, fontWeight: 600, color: T.red }}>{data!.brokenPipelines.length} pipeline{data!.brokenPipelines.length > 1 ? "s" : ""} cassé{data!.brokenPipelines.length > 1 ? "s" : ""}</span>
            </div>
          )}
        </div>

        {/* Sections */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          <Section title="Pipelines cassés" color={T.red} count={data?.brokenPipelines.length ?? 0}>
            {(data?.brokenPipelines ?? []).map((mr) => (
              <PipelineRow key={mr.id} mr={mr} onOpen={() => setDrawer(mrToDrawer(mr, "ci_failure"))} />
            ))}
          </Section>

          <Section title="Mes MRs ouvertes" color={T.indigo} count={data?.myMrs.length ?? 0}>
            {(data?.myMrs ?? []).map((mr) => (
              <MrRow key={mr.id} mr={mr} kind="mr_review" onOpen={() => setDrawer(mrToDrawer(mr, "mr_review"))} />
            ))}
          </Section>

          <Section title="En attente de ma review" color="#8b5cf6" count={data?.pendingReview.length ?? 0}>
            {(data?.pendingReview ?? []).map((mr) => (
              <MrRow key={mr.id} mr={mr} kind="mr_review" onOpen={() => setDrawer(mrToDrawer(mr, "mr_review"))} />
            ))}
          </Section>

          <Section title="Mes tickets en cours" color="#7c3aed" count={data?.myTickets.length ?? 0}>
            {(data?.myTickets ?? []).map((t) => (
              <TicketRow key={t.id} ticket={t} onOpen={() => setDrawer(ticketToDrawer(t))} />
            ))}
          </Section>

          {!loading && totalItems === 0 && (
            <div style={{ textAlign: "center", padding: "64px 0", color: T.text3 }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>✓</div>
              <div style={{ fontSize: 15, fontWeight: 550, color: T.text2 }}>Tout est propre</div>
              <div style={{ fontSize: 13, marginTop: 6 }}>Aucune MR, ticket ou pipeline en attente</div>
            </div>
          )}
        </div>
      </div>

      {drawer && <DetailDrawer item={drawer} onClose={() => setDrawer(null)} />}
    </div>
  );
}
