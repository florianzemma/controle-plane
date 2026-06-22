"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";

export interface DrawerItem {
  kind: "mr_review" | "ci_failure" | "ticket";
  id: string;
  title: string;
  repo: string;
  ref: string;
  ticket_id: string;
  context: string;
}

interface Props {
  item: DrawerItem;
  onClose: () => void;
}

const T = {
  surface: "#ffffff", border: "#ecedf1", text: "#14151b", text2: "#62656f",
  text3: "#9296a1", indigo: "#6366f1", indigoBg: "#eef0fe", red: "#e5484d",
};

const KIND_LABEL: Record<DrawerItem["kind"], string> = {
  mr_review: "MR",
  ci_failure: "CI",
  ticket: "TICKET",
};

const KIND_COLOR: Record<DrawerItem["kind"], { color: string; bg: string }> = {
  mr_review: { color: "#4f46e5", bg: "#eef0fe" },
  ci_failure: { color: "#dc2626", bg: "#fdeced" },
  ticket: { color: "#7c3aed", bg: "#f3e8ff" },
};

const REPO_PATH_MAP: Record<string, string> = {};

export default function DetailDrawer({ item, onClose }: Props) {
  const [launching, setLaunching] = useState(false);
  const [launched, setLaunched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [repoPaths, setRepoPaths] = useState<string[]>([]);
  const [selectedRepo, setSelectedRepo] = useState<string>("");
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const repoPath = REPO_PATH_MAP[item.repo] ?? `/repos/${item.repo}`;
    setRepoPaths([repoPath]);
    setSelectedRepo(repoPath);
  }, [item.repo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose();
  };

  const handleLaunch = async () => {
    setLaunching(true);
    setError(null);
    try {
      await api.openSession({
        workspace_id: "default",
        repo_path: selectedRepo,
        ticket_id: item.ticket_id,
        task_type: item.kind,
        context: item.context,
      });
      setLaunched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors du lancement");
    } finally {
      setLaunching(false);
    }
  };

  const kc = KIND_COLOR[item.kind];

  return (
    <div ref={overlayRef} onClick={handleOverlayClick} style={{ position: "fixed", inset: 0, background: "rgba(14,15,21,0.28)", backdropFilter: "blur(3px)", zIndex: 100, display: "flex", justifyContent: "flex-end", animation: "helmFade .2s ease" }}>
      <div style={{ width: 480, height: "100%", background: T.surface, display: "flex", flexDirection: "column", boxShadow: "-8px 0 40px -10px rgba(14,15,21,0.18)", animation: "helmSlideIn .28s cubic-bezier(.16,1,.3,1)" }}>

        {/* Header */}
        <div style={{ flex: "none", padding: "22px 24px 18px", borderBottom: `1px solid ${T.border}` }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 9 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: kc.color, background: kc.bg, padding: "3px 9px", borderRadius: 7, letterSpacing: "0.03em" }}>{KIND_LABEL[item.kind]}</span>
                <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3 }}>{item.repo}</span>
              </div>
              <h2 style={{ fontSize: 18, fontWeight: 600, color: T.text, lineHeight: 1.35, letterSpacing: "-0.02em", margin: 0 }}>{item.title}</h2>
              <div style={{ display: "flex", alignItems: "center", gap: 9, marginTop: 10 }}>
                <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11.5, color: T.text2, background: "#f3f4f6", padding: "4px 10px", borderRadius: 8, display: "flex", alignItems: "center", gap: 6 }}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><circle cx="6" cy="6" r="2.4" stroke="currentColor" strokeWidth="1.8"/><circle cx="6" cy="18" r="2.4" stroke="currentColor" strokeWidth="1.8"/><circle cx="18" cy="8" r="2.4" stroke="currentColor" strokeWidth="1.8"/><path d="M6 8.4V15.6M8.4 6.2H14a2 2 0 012 2v1.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
                  {item.ref}
                </span>
                <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11.5, color: T.text3 }}>{item.ticket_id}</span>
              </div>
            </div>
            <button onClick={onClose} style={{ flex: "none", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", background: "#f4f5f7", border: "none", borderRadius: 9, color: "#62656f", cursor: "pointer", fontSize: 15 }}>
              ✕
            </button>
          </div>
        </div>

        {/* Context preview */}
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "22px 24px" }}>
          <div style={{ marginBottom: 24 }}>
            <p style={{ margin: "0 0 12px", fontSize: 12, fontWeight: 600, color: T.text3, textTransform: "uppercase", letterSpacing: "0.07em" }}>Contexte injecté</p>
            <div style={{ background: "#f8f9fb", border: `1px solid ${T.border}`, borderRadius: 13, padding: "15px 16px", fontFamily: "var(--font-geist-mono)", fontSize: 12, color: T.text2, lineHeight: 1.65, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              {item.context}
            </div>
          </div>

          {/* Repo path selector */}
          <div>
            <p style={{ margin: "0 0 12px", fontSize: 12, fontWeight: 600, color: T.text3, textTransform: "uppercase", letterSpacing: "0.07em" }}>Répertoire du repo</p>
            {repoPaths.length > 1 ? (
              <select value={selectedRepo} onChange={(e) => setSelectedRepo(e.target.value)} style={{ width: "100%", height: 40, padding: "0 12px", border: `1px solid ${T.border}`, borderRadius: 10, background: T.surface, fontSize: 13, color: T.text, fontFamily: "var(--font-geist-mono)", cursor: "pointer" }}>
                {repoPaths.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "9px 13px", background: "#f8f9fb", border: `1px solid ${T.border}`, borderRadius: 10 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, color: T.text3 }}><path d="M3 6l9-3 9 3v6c0 5-4 8-9 9-5-1-9-4-9-9V6z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/></svg>
                <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 12.5, color: T.text2 }}>{selectedRepo || "Non configuré"}</span>
              </div>
            )}
          </div>

          <div style={{ height: 1, background: T.border, margin: "24px 0" }} />

          <div>
            <p style={{ margin: "0 0 12px", fontSize: 12, fontWeight: 600, color: T.text3, textTransform: "uppercase", letterSpacing: "0.07em" }}>Ce qui va se passer</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                { icon: "📄", text: "Écriture de .claude/task-context.md dans le repo" },
                { icon: "🖥", text: "Création d'une session tmux dédiée" },
                { icon: "🤖", text: "Lancement de claude (session interactive)" },
                { icon: "📨", text: "Injection du contexte comme seed prompt" },
              ].map(({ icon, text }) => (
                <div key={text} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 13px", background: "#f8f9fb", borderRadius: 11 }}>
                  <span style={{ fontSize: 16, flexShrink: 0 }}>{icon}</span>
                  <span style={{ fontSize: 13, color: T.text2, lineHeight: 1.4 }}>{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ flex: "none", padding: "18px 24px", borderTop: `1px solid ${T.border}` }}>
          {error && (
            <div style={{ marginBottom: 14, padding: "10px 14px", background: "#fdeced", border: `1px solid #fbc9cb`, borderRadius: 10, fontSize: 13, color: T.red }}>
              {error}
            </div>
          )}
          {launched ? (
            <div style={{ display: "flex", alignItems: "center", gap: 13, padding: "14px 18px", background: "#e7f6ec", border: `1px solid #a6e3b8`, borderRadius: 14 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#15a34a", flexShrink: 0, animation: "helmPulse 1.6s ease-in-out infinite" }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#15a34a" }}>Session lancée</div>
                <div style={{ fontSize: 12, color: "#166534", marginTop: 3 }}>Claude s'ouvre dans votre terminal — à toi de jouer !</div>
              </div>
            </div>
          ) : (
            <button
              onClick={handleLaunch}
              disabled={launching || !selectedRepo}
              style={{
                width: "100%", height: 54, border: "none", borderRadius: 14, cursor: launching ? "default" : "pointer",
                background: launching || !selectedRepo ? "#c7c9d9" : "linear-gradient(135deg,#6d6af5,#5046e5)",
                color: "#fff", fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 11,
                boxShadow: launching || !selectedRepo ? "none" : "0 4px 20px -4px rgba(99,102,241,0.5)",
                animation: !launching && selectedRepo ? "helmGlow 3s ease-in-out infinite" : "none",
              }}
            >
              {launching ? (
                <>
                  <div style={{ width: 16, height: 16, border: "2.5px solid rgba(255,255,255,0.4)", borderTopColor: "#fff", borderRadius: "50%", animation: "helmRing .7s linear infinite" }} />
                  Lancement…
                </>
              ) : (
                <>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 4l14 8-14 8V4z" fill="currentColor" /></svg>
                  Lancer une session Claude
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
