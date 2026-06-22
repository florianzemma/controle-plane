"use client";
import { useEffect, useRef } from "react";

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
  text3: "#9296a1", indigo: "#6366f1",
};

const KIND_LABEL: Record<DrawerItem["kind"], string> = {
  mr_review: "MR à reviewer",
  ci_failure: "Pipeline cassé",
  ticket: "Ticket",
  broken_pipeline: "Pipeline cassé",
};

const KIND_COLOR: Record<DrawerItem["kind"], { color: string; bg: string }> = {
  mr_review:      { color: "#4f46e5", bg: "#eef0fe" },
  ci_failure:     { color: "#dc2626", bg: "#fdeced" },
  ticket:         { color: "#7c3aed", bg: "#f3e8ff" },
  broken_pipeline:{ color: "#dc2626", bg: "#fdeced" },
};

export default function DetailDrawer({ item, onClose }: Props) {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const kc = KIND_COLOR[item.kind];

  return (
    <div
      ref={overlayRef}
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
      style={{ position: "fixed", inset: 0, background: "rgba(14,15,21,0.28)", backdropFilter: "blur(3px)", zIndex: 100, display: "flex", justifyContent: "flex-end", animation: "helmFade .2s ease" }}
    >
      <div style={{ width: 440, height: "100%", background: T.surface, display: "flex", flexDirection: "column", boxShadow: "-8px 0 40px -10px rgba(14,15,21,0.18)", animation: "helmSlideIn .28s cubic-bezier(.16,1,.3,1)" }}>

        {/* Header */}
        <div style={{ flex: "none", padding: "22px 24px 18px", borderBottom: `1px solid ${T.border}` }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 9 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: kc.color, background: kc.bg, padding: "3px 9px", borderRadius: 7, letterSpacing: "0.03em" }}>
                  {KIND_LABEL[item.kind]}
                </span>
                <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11, color: T.text3 }}>{item.repo}</span>
              </div>
              <h2 style={{ fontSize: 18, fontWeight: 600, color: T.text, lineHeight: 1.35, letterSpacing: "-0.02em", margin: 0 }}>{item.title}</h2>
              <div style={{ display: "flex", alignItems: "center", gap: 9, marginTop: 10 }}>
                <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11.5, color: T.text2, background: "#f3f4f6", padding: "4px 10px", borderRadius: 8 }}>
                  {item.branch}
                </span>
                {item.ticket_key && (
                  <span style={{ fontFamily: "var(--font-geist-mono)", fontSize: 11.5, color: T.text3 }}>{item.ticket_key}</span>
                )}
              </div>
            </div>
            <button onClick={onClose} style={{ flex: "none", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", background: "#f4f5f7", border: "none", borderRadius: 9, color: T.text2, cursor: "pointer", fontSize: 15 }}>
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
          {item.web_url && (
            <a
              href={item.web_url}
              target="_blank"
              rel="noreferrer"
              style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "#f8f9fb", border: `1px solid ${T.border}`, borderRadius: 12, fontSize: 13, color: T.indigo, fontWeight: 550, textDecoration: "none" }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6m0 0v6m0-6L10 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              Ouvrir dans {item.kind === "ticket" ? "Jira" : "GitHub / GitLab"}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
