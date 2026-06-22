import { z } from "zod";

// ─── Commands: control-plane → daemon ────────────────────────────────────────

export const OpenSessionCommand = z.object({
  type: z.literal("open_session"),
  session_id: z.string().uuid(),
  workspace_id: z.string(),
  repo_path: z.string(),
  ticket_id: z.string(),
  task_type: z.enum(["ticket", "ci_failure", "mr_review"]),
  context: z.string(),
});

export const CloseSessionCommand = z.object({
  type: z.literal("close_session"),
  session_name: z.string(),
});

export const DaemonCommand = z.discriminatedUnion("type", [
  OpenSessionCommand,
  CloseSessionCommand,
]);

// ─── Events: daemon → control-plane ──────────────────────────────────────────

export const DaemonReadyEvent = z.object({
  type: z.literal("daemon_ready"),
  workspace_id: z.string(),
  daemon_version: z.string(),
  hostname: z.string(),
});

export const SessionStartedEvent = z.object({
  type: z.literal("session_started"),
  session_id: z.string().uuid(),
  session_name: z.string(),
  workspace_id: z.string(),
  ticket_id: z.string(),
  pid: z.number().int(),
});

export const SessionOutputEvent = z.object({
  type: z.literal("session_output"),
  session_name: z.string(),
  output: z.string(),
  timestamp: z.string().datetime(),
});

export const SessionEndedEvent = z.object({
  type: z.literal("session_ended"),
  session_name: z.string(),
  session_id: z.string().uuid(),
  exit_code: z.number().int().optional(),
});

export const SessionErrorEvent = z.object({
  type: z.literal("session_error"),
  session_id: z.string().uuid(),
  error: z.string(),
});

export const DaemonEvent = z.discriminatedUnion("type", [
  DaemonReadyEvent,
  SessionStartedEvent,
  SessionOutputEvent,
  SessionEndedEvent,
  SessionErrorEvent,
]);

// ─── Types ────────────────────────────────────────────────────────────────────

export type OpenSessionCommand = z.infer<typeof OpenSessionCommand>;
export type CloseSessionCommand = z.infer<typeof CloseSessionCommand>;
export type DaemonCommand = z.infer<typeof DaemonCommand>;

export type DaemonReadyEvent = z.infer<typeof DaemonReadyEvent>;
export type SessionStartedEvent = z.infer<typeof SessionStartedEvent>;
export type SessionOutputEvent = z.infer<typeof SessionOutputEvent>;
export type SessionEndedEvent = z.infer<typeof SessionEndedEvent>;
export type SessionErrorEvent = z.infer<typeof SessionErrorEvent>;
export type DaemonEvent = z.infer<typeof DaemonEvent>;
