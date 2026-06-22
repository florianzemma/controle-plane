import { z } from "zod";
import type { SessionStatus } from "./ws-events.js";

// ─── Domain models ────────────────────────────────────────────────────────────
// These are the in-memory/transport shapes.
// When Prisma is added, a PrismaRepository will implement the Repository
// interfaces in control-plane using these same types — no changes here.

export interface Workspace {
  id: string;
  name: string;
  daemon_token_hash: string;
  claude_config_dir: string;
}

export interface Repo {
  id: string;
  workspace_id: string;
  name: string;
  provider: "gitlab";
  provider_id: string;
  local_path: string;
  default_branch: string;
  web_url: string;
}

export const PipelineStatusEnum = z.enum(["running", "success", "failed", "canceled", "pending"]);
export type PipelineStatus = z.infer<typeof PipelineStatusEnum>;

export interface PullRequest {
  id: string;
  workspace_id: string;
  repo_id: string;
  provider_iid: number;
  title: string;
  author: string;
  source_branch: string;
  target_branch: string;
  web_url: string;
  draft: boolean;
  pipeline_status: PipelineStatus | null;
  updated_at: string;
}

export interface Ticket {
  id: string;
  workspace_id: string;
  provider_key: string;
  title: string;
  description: string;
  status: string;
  priority: "highest" | "high" | "medium" | "low" | "lowest";
  assignee: string | null;
  web_url: string;
  updated_at: string;
}

export interface Environment {
  id: string;
  workspace_id: string;
  repo_id: string;
  name: string;
  url: string;
  status: "available" | "stopped" | "deploying";
}

export interface AgentSession {
  id: string;
  workspace_id: string;
  session_name: string;
  ticket_id: string;
  repo_path: string;
  status: SessionStatus;
  pid: number | null;
  output_excerpt: string;
  created_at: string;
  updated_at: string;
}

// ─── Repository interfaces (swap in-memory → Prisma without touching callers) ─

export interface SessionRepository {
  findAll(workspace_id: string): Promise<AgentSession[]>;
  findById(id: string): Promise<AgentSession | null>;
  findByName(session_name: string): Promise<AgentSession | null>;
  save(session: AgentSession): Promise<void>;
  update(id: string, patch: Partial<AgentSession>): Promise<void>;
}

export interface WorkspaceRepository {
  findById(id: string): Promise<Workspace | null>;
  findByDaemonToken(token: string): Promise<Workspace | null>;
}
