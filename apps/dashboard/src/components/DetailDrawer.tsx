"use client";
import { useEffect, useRef, useState } from "react";

export interface DrawerItem {
  kind: "mr_review" | "ci_failure" | "ticket" | "broken_pipeline";
  id: string;
  title: string;
  repo: string;
  branch: string;
  ticket_key?: string;
  web_url?: string;
}

interface Props {
  item: DrawerItem;
  onClose: () => void;
}

const T = {
  surface: "#ffffff", border: "#ecedf1", text: "#14151b", text2: "#62656f",
  text3: "#9296a1", indigo: "#6366f1", red: "#e5484d",
};

const KIND_LABEL: Record<DrawerItem["kind"], string> = {
  mr_review: "MR à reviewer",
  ci_failure: "Pipeline cassé",
  ticket: "Ticket",
  broken_pipeline: "Pipeline cassé",
};

const KIND_COLOR: Record<DrawerItem["kind"], { color: string; bg: string }> = {
  mr_review: { color: "#4f46e5", bg: "#eef0fe" },
  ci_failure: { color: "#dc2626", bg: "#fdeced" },
  ticket: { color: "#7c3aed", bg: "#f3e8ff" },
  broken_pipeline: { color: "#dc2626", bg: "#fdeced" },
};

export default function DetailDrawer({ item, onClose }: Props) {
  const [launching, setLaunching] = useState(false);
  const [launched, setLaunched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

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
      const token = process.env.NEXT_PUBLIC_LAUNCHER_TOKEN ?? "dev-token";
      const res = await fetch("http://localhost:3002/launch", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          repo: item.repo,
          branch: item.branch,
          ticket: item.ticket_key ?? item.id,
        }),
      });
      if (!res.ok) throw new Error(`Launcher → ${res.status}`);
      setLaunched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors du lancement");
    } finally {
      setLaunching(false);
    }
  };

  const kc = KIND_COLOR[item.kind];

  return (
    <div ref={overlayRef} onClick={handleOverlayClick} style={{ position: "fixed", inset: 0, background: "rgba(14,15,21,0.28)", backdropFilter: "blur(3px)", zIndex: 100, display: "flex", justifyContent: "flex-end" }}>
      <div style={{ width: 480, height: "100%", background: T.surface, display: "flex", flexDirection: "column", boxShadow: "-8px 0 40px -10px rgba(14,15,21,0.18)" }}>

        <div style={{ flex: "none", padding: "22px 24px 18px", borderBottom: `1px solid ${T.border}` }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 9 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: kc.color, background: kc.bg, padding: "3px 9px", borderRadius: 7, letterSpacing: "0.03em" }}>{KIND_LABEL[item.kind]}</span>
                <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3 }}>{item.repo}</span>
              </div>
              <h2 style={{ fontSize: 18, fontWeight: 600, color: T.text, lineHeight: 1.35, letterSpacing: "-0.02em", margin: 0 }}>{item.title}</h2>
              <div style={{ marginTop: 10 }}>
                <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11.5, color: T.text2, background: "#f3f4f6", padding: "4px 10px", borderRadius: 8 }}>
                  {item.branch}
                </span>
                {item.ticket_key && (
                  <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11.5, color: T.text3, marginLeft: 8 }}>{item.ticket_key}</span>
                )}
              </div>
            </div>
            <button onClick={onClose} style={{ flex: "none", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", background: "#f4f5f7", border: "none", borderRadius: 9, color: "#62656f", cursor: "pointer", fontSize: 15 }}>
              ✕
            </button>
          </div>
        </div>

        <div style={{ flex: 1 }} />

        <div style={{ flex: "none", padding: "18px 24px", borderTop: `1px solid ${T.border}` }}>
          {error && (
            <div style={{ marginBottom: 14, padding: "10px 14px", background: "#fdeced", border: "1px solid #fbc9cb", borderRadius: 10, fontSize: 13, color: T.red }}>
              {error}
            </div>
          )}
          {item.web_url && (
            <a href={item.web_url} target="_blank" rel="noreferrer" style={{ display: "block", textAlign: "center", marginBottom: 12, fontSize: 13, color: T.text3, textDecoration: "none" }}>
              Ouvrir dans GitLab / Jira ↗
            </a>
          )}
          {launched ? (
            <div style={{ display: "flex", alignItems: "center", gap: 13, padding: "14px 18px", background: "#e7f6ec", border: "1px solid #a6e3b8", borderRadius: 14 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#15a34a", flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#15a34a" }}>Terminal ouvert</div>
                <div style={{ fontSize: 12, color: "#166534", marginTop: 3 }}>Claude démarre dans iTerm — à toi de jouer !</div>
              </div>
            </div>
          ) : (
            <button
              onClick={handleLaunch}
              disabled={launching}
              style={{
                width: "100%", height: 54, border: "none", borderRadius: 14,
                cursor: launching ? "default" : "pointer",
                background: launching ? "#c7c9d9" : "linear-gradient(135deg,#6d6af5,#5046e5)",
                color: "#fff", fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 11,
                boxShadow: launching ? "none" : "0 4px 20px -4px rgba(99,102,241,0.5)",
              }}
            >
              {launching ? "Lancement…" : (
                <>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 4l14 8-14 8V4z" fill="currentColor" /></svg>
                  Lancer Claude sur ce ticket
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
