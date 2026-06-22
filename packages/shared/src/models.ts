import { z } from "zod";

export interface Workspace {
  id: string;
  name: string;
  token_hash: string;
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

export interface WorkspaceRepository {
  findById(id: string): Promise<Workspace | null>;
}
