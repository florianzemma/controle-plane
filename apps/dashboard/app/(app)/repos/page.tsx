"use client";
import { useEffect, useState } from "react";
import { api, type DailyView } from "../../../src/lib/api";
import type { PullRequest } from "@cockpit/shared";
import DetailDrawer, { type DrawerItem } from "../../../src/components/DetailDrawer";

const T = {
  surface: "#ffffff", border: "#ecedf1", text: "#14151b", text2: "#62656f",
  text3: "#9296a1", indigo: "#6366f1", indigoBg: "#eef0fe", green: "#15a34a",
  red: "#e5484d", amber: "#d97706",
};

interface RepoGroup {
  name: string;
  mrs: PullRequest[];
}

function statusBadge(status: string | null) {
  if (status === "success") return { color: "#15a34a", bg: "#e7f6ec", label: "✓" };
  if (status === "failed") return { color: "#e5484d", bg: "#fdeced", label: "✗" };
  if (status === "running") return { color: "#d97706", bg: "#fdf2e0", label: "●" };
  return null;
}

function MrRow({ mr, onLaunch }: { mr: PullRequest; onLaunch: () => void }) {
  const ci = statusBadge(mr.pipeline_status);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 18px", borderBottom: `1px solid ${T.border}` }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 550, color: "#22242b", lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 4 }}>{mr.title}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3, background: "#f3f4f6", padding: "2px 7px", borderRadius: 6 }}>{mr.source_branch}</span>
          <span style={{ fontSize: 11, color: T.text3 }}>→ {mr.target_branch}</span>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 9, flexShrink: 0 }}>
        {ci && (
          <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 600, color: ci.color, background: ci.bg, padding: "3px 9px", borderRadius: 8 }}>
            {ci.label}
          </span>
        )}
        <span style={{ fontSize: 11, color: T.text3 }}>{mr.author}</span>
        <button onClick={(e) => { e.stopPropagation(); onLaunch(); }} style={{ height: 32, padding: "0 12px", border: "none", borderRadius: 9, background: T.indigoBg, color: "#4f46e5", fontSize: 12, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M5 4l14 8-14 8V4z" fill="currentColor" /></svg>
          Session
        </button>
      </div>
    </div>
  );
}

function RepoSection({ group, onMrLaunch }: { group: RepoGroup; onMrLaunch: (mr: PullRequest) => void }) {
  const [open, setOpen] = useState(true);
  const failCount = group.mrs.filter((m) => m.pipeline_status === "failed").length;
  return (
    <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 16, overflow: "hidden", boxShadow: "0 1px 2px rgba(16,18,28,.04)", animation: "helmFade .35s ease backwards" }}>
      <button onClick={() => setOpen((v) => !v)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 13, padding: "14px 18px", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}>
        <div style={{ width: 32, height: 32, borderRadius: 9, background: `hsl(${group.name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % 360}, 60%, 92%)`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" style={{ color: `hsl(${group.name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % 360}, 55%, 40%)` }}><path d="M3 3h4v4H3zM10 3h4v4h-4zM17 3h4v4h-4zM3 10h4v4H3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><rect x="10" y="10" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.8"/></svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: T.text, letterSpacing: "-0.01em" }}>{group.name}</div>
          <div style={{ fontSize: 12, color: T.text3, marginTop: 2 }}>{group.mrs.length} MR{group.mrs.length !== 1 ? "s" : ""}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          {failCount > 0 && (
            <span style={{ fontSize: 11, fontWeight: 600, color: "#e5484d", background: "#fdeced", padding: "2px 8px", borderRadius: 7 }}>⚡ {failCount} CI</span>
          )}
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ color: T.text3, transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform .2s" }}><path d="M7 10l5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
      </button>
      {open && (
        <div style={{ borderTop: `1px solid ${T.border}` }}>
          {group.mrs.length === 0 ? (
            <div style={{ padding: "18px 18px", fontSize: 13, color: T.text3, textAlign: "center" }}>Aucune MR ouverte</div>
          ) : (
            group.mrs.map((mr) => <MrRow key={mr.id} mr={mr} onLaunch={() => onMrLaunch(mr)} />)
          )}
        </div>
      )}
    </div>
  );
}

export default function ReposPage() {
  const [data, setData] = useState<DailyView | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState<DrawerItem | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api.daily().then(setData).catch(console.error).finally(() => setLoading(false));
    const id = setInterval(() => api.daily().then(setData).catch(console.error), 30_000);
    return () => clearInterval(id);
  }, []);

  const allMrs = [...(data?.ci_failures ?? []), ...(data?.mrs_to_review ?? []), ...(data?.my_mrs ?? [])];

  const byRepo = allMrs.reduce<Record<string, PullRequest[]>>((acc, mr) => {
    if (!acc[mr.repo_id]) acc[mr.repo_id] = [];
    if (!acc[mr.repo_id]!.some((m) => m.id === mr.id)) acc[mr.repo_id]!.push(mr);
    return acc;
  }, {});

  const groups: RepoGroup[] = Object.entries(byRepo)
    .map(([name, mrs]) => ({ name, mrs }))
    .filter((g) => !search || g.name.toLowerCase().includes(search.toLowerCase()));

  const totalMrs = allMrs.length;
  const failMrs = (data?.ci_failures.length ?? 0);

  const handleMrLaunch = (mr: PullRequest) => {
    const kind = mr.pipeline_status === "failed" ? "ci_failure" : "mr_review";
    setDrawer({
      kind,
      id: mr.id,
      title: mr.title,
      repo: mr.repo_id,
      ref: mr.source_branch,
      ticket_id: `MR-${mr.provider_iid}`,
      context: `${kind === "ci_failure" ? "Fix CI failure" : "Review MR"}: ${mr.title}\nBranch: ${mr.source_branch} → ${mr.target_branch}\nAuthor: ${mr.author}`,
    });
  };

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Header */}
      <div style={{ flex: "none", display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "26px 30px 18px" }}>
        <div>
          <h1 style={{ fontSize: 25, fontWeight: 600, letterSpacing: "-0.025em", color: T.text }}>Repos</h1>
          <p style={{ marginTop: 7, fontSize: 14, color: T.text2 }}>
            {loading ? "Chargement…" : `${groups.length} repo${groups.length !== 1 ? "s" : ""} · ${totalMrs} MR${totalMrs !== 1 ? "s" : ""}${failMrs > 0 ? ` · ${failMrs} CI en échec` : ""}`}
          </p>
        </div>
        <div style={{ position: "relative" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: T.text3, pointerEvents: "none" }}><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2"/><path d="M21 21l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filtrer les repos…" style={{ height: 36, paddingLeft: 36, paddingRight: 14, border: `1px solid ${T.border}`, borderRadius: 10, background: T.surface, fontSize: 13, color: T.text, outline: "none", width: 230 }} />
        </div>
      </div>

      {/* Repos list */}
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
        <div style={{ maxWidth: 860, margin: "0 auto", padding: "4px 30px 48px", display: "flex", flexDirection: "column", gap: 12 }}>
          {!loading && groups.length === 0 && (
            <div style={{ textAlign: "center", padding: "80px 24px" }}>
              <div style={{ fontSize: 40, marginBottom: 18 }}>📁</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: T.text, marginBottom: 10 }}>
                {search ? "Aucun repo ne correspond" : "Aucune MR ouverte"}
              </div>
              <div style={{ fontSize: 14, color: T.text2 }}>
                {search ? "Essaie un autre terme de recherche" : "Toutes les branches sont propres 🎉"}
              </div>
            </div>
          )}
          {groups.map((g) => (
            <RepoSection key={g.name} group={g} onMrLaunch={handleMrLaunch} />
          ))}
        </div>
      </div>

      {drawer && <DetailDrawer item={drawer} onClose={() => setDrawer(null)} />}
    </div>
  );
}
