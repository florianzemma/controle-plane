"use client";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const T = {
  bg: "#f5f6f8", surface: "#ffffff", border: "#ecedf1",
  text: "#14151b", text2: "#62656f", text3: "#9296a1",
  indigo: "#6366f1", indigoBg: "#eef0fe", indigoHover: "#e2e5fd",
  green: "#15a34a", red: "#e5484d", amber: "#d97706",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [notifOpen, setNotifOpen] = useState(false);
  const [wsOpen, setWsOpen] = useState(false);

  const navItems = [
    { label: "Daily", href: "/daily" },
    { label: "Repos", href: "/repos" },
    { label: "Sessions", href: "/sessions", count: 2 },
  ];

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: T.bg, overflow: "hidden", position: "relative" }}>
      {/* ── TOP BAR ── */}
      <header style={{ flex: "none", height: 58, display: "flex", alignItems: "center", gap: 16, padding: "0 22px", background: T.surface, borderBottom: `1px solid ${T.border}`, position: "relative", zIndex: 40 }}>
        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, paddingRight: 4 }}>
          <div style={{ width: 26, height: 26, borderRadius: 8, background: "linear-gradient(140deg,#6366f1,#4f46e5)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 8px -2px rgba(99,102,241,0.55)" }}>
            <div style={{ width: 11, height: 11, border: "2px solid #fff", borderRadius: "50%", borderBottomColor: "transparent", transform: "rotate(40deg)" }} />
          </div>
          <span style={{ fontWeight: 600, fontSize: 15, letterSpacing: "-0.02em", color: T.text }}>Helm</span>
        </div>

        <div style={{ width: 1, height: 22, background: T.border }} />

        {/* Workspace */}
        <button onClick={() => { setWsOpen((v) => !v); setNotifOpen(false); }} style={{ display: "flex", alignItems: "center", gap: 8, height: 34, padding: "0 11px 0 9px", background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10, color: "#3b3e47", fontSize: 13, cursor: "pointer" }}>
          <span style={{ width: 18, height: 18, borderRadius: 6, background: T.indigo, display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 10, fontWeight: 700 }}>A</span>
          <span style={{ fontWeight: 550, color: T.text, whiteSpace: "nowrap" }}>Acme Cloud</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ opacity: 0.45 }}><path d="M7 10l5 5 5-5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>

        {/* Nav */}
        <nav style={{ display: "flex", alignItems: "center", gap: 3, marginLeft: 2 }}>
          {navItems.map((item) => {
            const active = path.startsWith(item.href);
            return (
              <button key={item.href} onClick={() => router.push(item.href)} style={{ height: 34, padding: "0 13px", border: "none", borderRadius: 9, background: active ? "#eceef1" : "transparent", color: active ? T.text : "#62656f", fontSize: 13, fontWeight: 550, cursor: "pointer", display: "flex", alignItems: "center", gap: 7 }}>
                {item.label}
                {item.count !== undefined && (
                  <span style={{ fontSize: 11, fontWeight: 600, color: T.indigo, background: T.indigoBg, padding: "1px 7px", borderRadius: 7, lineHeight: "17px" }}>{item.count}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div style={{ flex: 1 }} />

        {/* Search */}
        <button style={{ display: "flex", alignItems: "center", gap: 9, height: 34, width: 260, padding: "0 11px", background: "#f3f4f6", border: "1px solid transparent", borderRadius: 10, color: "#9296a1", fontSize: 13, cursor: "pointer" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" /><path d="M21 21l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          <span>Rechercher ou sauter à…</span>
          <span style={{ marginLeft: "auto", fontSize: 11, border: `1px solid ${T.border}`, background: T.surface, borderRadius: 6, padding: "1px 6px", color: "#9296a1" }}>⌘K</span>
        </button>

        {/* Notif */}
        <button onClick={() => { setNotifOpen((v) => !v); setWsOpen(false); }} style={{ position: "relative", width: 36, height: 34, display: "flex", alignItems: "center", justifyContent: "center", background: notifOpen ? "#f0f1f4" : T.surface, border: `1px solid ${T.border}`, borderRadius: 10, color: "#52555f", cursor: "pointer" }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><path d="M13.7 21a2 2 0 01-3.4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          <span style={{ position: "absolute", top: 4, right: 6, width: 8, height: 8, borderRadius: "50%", background: T.indigo, border: "2px solid #fff" }} />
        </button>

        {/* Avatar */}
        <div style={{ width: 34, height: 34, borderRadius: "50%", background: "linear-gradient(135deg,#6366f1,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 600, color: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.12)" }}>EM</div>
      </header>

      {/* ── MAIN ── */}
      <main style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {children}
      </main>
    </div>
  );
}
