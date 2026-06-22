"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "../../../src/lib/api";
import { useSseStream } from "../../../src/hooks/useSseStream";
import type { AgentSession, DashboardSseEvent } from "@cockpit/shared";

const T = {
  surface: "#ffffff", border: "#ecedf1", text: "#14151b", text2: "#62656f",
  text3: "#9296a1", indigo: "#6366f1", indigoBg: "#eef0fe", green: "#15a34a",
  red: "#e5484d", amber: "#d97706",
};

const STATUS_META: Record<AgentSession["status"], { label: string; color: string; bg: string; pulse: boolean }> = {
  running: { label: "En cours", color: "#15a34a", bg: "#e7f6ec", pulse: true },
  awaiting_review: { label: "En attente", color: "#d97706", bg: "#fdf2e0", pulse: false },
  done: { label: "Terminée", color: "#9296a1", bg: "#f4f5f7", pulse: false },
  error: { label: "Erreur", color: "#e5484d", bg: "#fdeced", pulse: false },
};

interface LiveOutput {
  lines: string[];
  scrollRef: React.RefObject<HTMLDivElement | null>;
}

function useSessionOutput(sessionName: string, excerpt: string): LiveOutput {
  const [lines, setLines] = useState<string[]>(() => excerpt ? [excerpt] : []);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (excerpt && lines.length === 0) setLines([excerpt]);
  }, [excerpt]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  return { lines, scrollRef };
}

function SessionCard({ session, onOutput }: { session: AgentSession; onOutput?: (lines: string[]) => void }) {
  const meta = STATUS_META[session.status];
  const active = session.status === "running";
  const [elapsed, setElapsed] = useState(() => Math.floor((Date.now() - new Date(session.created_at).getTime()) / 1000));
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - new Date(session.created_at).getTime()) / 1000)), 1000);
    return () => clearInterval(id);
  }, [active, session.created_at]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [session.output_excerpt]);

  const duration = elapsed < 60 ? `${elapsed}s` : `${Math.floor(elapsed / 60)}m${(elapsed % 60).toString().padStart(2, "0")}s`;

  return (
    <div style={{ background: T.surface, border: `1px solid ${active ? T.indigo : T.border}`, borderRadius: 16, padding: "18px 20px", boxShadow: active ? `0 0 0 2px #e0e1fd, 0 4px 16px -6px rgba(99,102,241,.2)` : "0 1px 2px rgba(16,18,28,.04)", animation: "helmFade .35s ease backwards", transition: "box-shadow .2s, border-color .2s" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 9 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 600, color: meta.color, background: meta.bg, padding: "3px 9px", borderRadius: 7 }}>
              {meta.pulse && <span style={{ width: 7, height: 7, borderRadius: "50%", background: meta.color, animation: "helmPulse 1.6s ease-in-out infinite", display: "inline-block", flexShrink: 0 }} />}
              {meta.label}
            </span>
            <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3 }}>{session.ticket_id}</span>
            <span style={{ flex: 1 }} />
            {active && <span style={{ fontSize: 11, color: T.indigo, fontFamily: "var(--font-geist-mono)", fontWeight: 600 }}>{duration}</span>}
            {!active && <span style={{ fontSize: 11, color: T.text3 }}>{duration}</span>}
          </div>
          <div style={{ fontSize: 14.5, fontWeight: 600, color: T.text, letterSpacing: "-0.015em", marginBottom: 5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{session.session_name}</div>
          <div style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3 }}>{session.repo_path}</div>
        </div>
      </div>
      <div ref={scrollRef} style={{ marginTop: 14, padding: "11px 14px", background: "#0f1117", border: `1px solid #2a2d3a`, borderRadius: 11, fontFamily: "var(--font-geist-mono)", fontSize: 11.5, color: "#c9d1d9", lineHeight: 1.65, overflow: "auto", maxHeight: 130, minHeight: 48 }}>
        {session.output_excerpt ? (
          <pre style={{ margin: 0, whiteSpace: "pre-wrap", wordBreak: "break-all" }}>{session.output_excerpt}</pre>
        ) : (
          <span style={{ color: "#484f58", fontStyle: "italic" }}>{active ? "En attente de sortie…" : "—"}</span>
        )}
        {active && (
          <span style={{ display: "inline-block", width: 7, height: 14, background: T.indigo, borderRadius: 2, animation: "helmCaret .9s ease-in-out infinite", verticalAlign: "text-bottom", marginLeft: 2 }} />
        )}
      </div>
    </div>
  );
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<AgentSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | AgentSession["status"]>("all");

  useEffect(() => {
    const load = () => api.sessions().then((r) => setSessions(r.sessions)).catch(console.error);
    load().finally(() => setLoading(false));
    // Slow polling as fallback; SSE handles real-time updates
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, []);

  useSseStream("default", (event: DashboardSseEvent) => {
    if (event.type === "session_output") {
      setSessions((prev) =>
        prev.map((s) =>
          s.session_name === event.session_name
            ? { ...s, output_excerpt: event.output.slice(-500), updated_at: event.timestamp }
            : s,
        ),
      );
    } else if (event.type === "session_updated") {
      setSessions((prev) =>
        prev.map((s) =>
          s.id === event.session_id
            ? { ...s, status: event.status, session_name: event.session_name, updated_at: event.updated_at }
            : s,
        ),
      );
    }
  });

  const counts = sessions.reduce((acc, s) => { acc[s.status] = (acc[s.status] ?? 0) + 1; return acc; }, {} as Record<string, number>);
  const visible = filter === "all" ? sessions : sessions.filter((s) => s.status === filter);

  const filters: { key: "all" | AgentSession["status"]; label: string }[] = [
    { key: "all", label: "Toutes" },
    { key: "running", label: "En cours" },
    { key: "awaiting_review", label: "En attente" },
    { key: "done", label: "Terminées" },
    { key: "error", label: "Erreurs" },
  ];

  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Header */}
      <div style={{ flex: "none", display: "flex", alignItems: "flex-end", justifyContent: "space-between", padding: "26px 30px 18px" }}>
        <div>
          <h1 style={{ fontSize: 25, fontWeight: 600, letterSpacing: "-0.025em", color: T.text }}>Sessions</h1>
          <p style={{ marginTop: 7, fontSize: 14, color: T.text2 }}>
            {loading ? "Chargement…" : `${counts["running"] ?? 0} active · ${sessions.length} total`}
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4, background: "#eceef1", borderRadius: 11, padding: 3 }}>
          {filters.map((f) => {
            const cnt = f.key === "all" ? sessions.length : (counts[f.key] ?? 0);
            return (
              <button key={f.key} onClick={() => setFilter(f.key)} style={{ height: 30, padding: "0 11px", border: "none", borderRadius: 8, background: filter === f.key ? T.surface : "transparent", color: filter === f.key ? T.text : T.text2, fontSize: 12.5, fontWeight: 550, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, boxShadow: filter === f.key ? "0 1px 3px rgba(16,18,28,.08)" : "none" }}>
                {f.label}
                {cnt > 0 && <span style={{ fontSize: 11, color: filter === f.key && f.key !== "all" ? STATUS_META[f.key as AgentSession["status"]].color : T.text3, background: "#f4f5f7", padding: "0 6px", borderRadius: 6 }}>{cnt}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
        <div style={{ maxWidth: 960, margin: "0 auto", padding: "4px 30px 48px" }}>
          {!loading && visible.length === 0 && (
            <div style={{ textAlign: "center", padding: "80px 24px" }}>
              <div style={{ fontSize: 40, marginBottom: 18 }}>🤖</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: T.text, marginBottom: 10 }}>Aucune session</div>
              <div style={{ fontSize: 14, color: T.text2 }}>Lance une session depuis Daily ou Repos</div>
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(420px, 1fr))", gap: 14 }}>
            {visible.map((s) => (
              <SessionCard key={s.id} session={s} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
