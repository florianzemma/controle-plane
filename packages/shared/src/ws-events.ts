import { z } from "zod";

// ─── SSE events: control-plane → dashboard ────────────────────────────────────

export const SessionStatusEnum = z.enum(["running", "awaiting_review", "done", "error"]);

export const SessionUpdatedSseEvent = z.object({
  type: z.literal("session_updated"),
  session_id: z.string().uuid(),
  session_name: z.string(),
  status: SessionStatusEnum,
  ticket_id: z.string(),
  output_excerpt: z.string().optional(),
  updated_at: z.string().datetime(),
});

export const SessionOutputSseEvent = z.object({
  type: z.literal("session_output"),
  session_name: z.string(),
  output: z.string(),
  timestamp: z.string().datetime(),
});

export const MrUpdatedSseEvent = z.object({
  type: z.literal("mr_updated"),
  workspace_id: z.string(),
  mr_id: z.string(),
});

export const DashboardSseEvent = z.discriminatedUnion("type", [
  SessionUpdatedSseEvent,
  SessionOutputSseEvent,
  MrUpdatedSseEvent,
]);

// ─── Types ────────────────────────────────────────────────────────────────────

export type SessionStatus = z.infer<typeof SessionStatusEnum>;
export type SessionUpdatedSseEvent = z.infer<typeof SessionUpdatedSseEvent>;
export type SessionOutputSseEvent = z.infer<typeof SessionOutputSseEvent>;
export type MrUpdatedSseEvent = z.infer<typeof MrUpdatedSseEvent>;
export type DashboardSseEvent = z.infer<typeof DashboardSseEvent>;
