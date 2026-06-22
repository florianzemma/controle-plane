import type { PipelineStatus, PullRequest } from "@cockpit/shared";
import type { GitProvider } from "./git-provider.interface";

interface GitLabUser {
  id: number;
  username: string;
  name: string;
}

interface GitLabPipeline {
  id: number;
  status: string;
  web_url: string;
}

interface GitLabMr {
  id: number;
  iid: number;
  project_id: number;
  title: string;
  author: GitLabUser;
  source_branch: string;
  target_branch: string;
  web_url: string;
  draft: boolean;
  work_in_progress: boolean;
  head_pipeline: GitLabPipeline | null;
  updated_at: string;
  state: string;
}

function normalizePipelineStatus(status?: string): PipelineStatus | null {
  const map: Record<string, PipelineStatus> = {
    running: "running",
    success: "success",
    failed: "failed",
    canceled: "canceled",
    pending: "pending",
    skipped: "success",
    manual: "pending",
    scheduled: "pending",
  };
  return status !== undefined ? (map[status] ?? null) : null;
}

function toModel(mr: GitLabMr, workspace_id: string): PullRequest {
  return {
    id: `${workspace_id}:gl:${mr.project_id}:${mr.iid}`,
    workspace_id,
    repo_id: String(mr.project_id),
    provider_iid: mr.iid,
    title: mr.title,
    author: mr.author.username,
    source_branch: mr.source_branch,
    target_branch: mr.target_branch,
    web_url: mr.web_url,
    draft: mr.draft || mr.work_in_progress,
    pipeline_status: normalizePipelineStatus(mr.head_pipeline?.status),
    updated_at: mr.updated_at,
  };
}

export class GitLabAdapter implements GitProvider {
  readonly name = "gitlab";
  private userId: number | null = null;

  constructor(
    private readonly baseUrl: string,
    private readonly token: string,
  ) {}

  async getPullRequests(workspace_id: string): Promise<PullRequest[]> {
    if (this.userId === null) {
      const user = await this.fetch<GitLabUser>("/api/v4/user");
      this.userId = user.id;
    }

    const [myMrs, reviewMrs] = await Promise.all([
      this.fetchList<GitLabMr>("/api/v4/merge_requests?scope=created_by_me&state=opened&per_page=50"),
      this.fetchList<GitLabMr>(`/api/v4/merge_requests?reviewer_id=${this.userId}&state=opened&per_page=50`),
    ]);

    const deduped = new Map(
      [...myMrs, ...reviewMrs].map((mr) => [`${mr.project_id}:${mr.iid}`, mr]),
    );

    return [...deduped.values()].map((mr) => toModel(mr, workspace_id));
  }

  private async fetch<T>(path: string): Promise<T> {
    const res = await globalThis.fetch(`${this.baseUrl}${path}`, {
      headers: { "PRIVATE-TOKEN": this.token },
    });
    if (!res.ok) throw new Error(`GitLab ${path} → ${res.status}`);
    return res.json() as Promise<T>;
  }

  private async fetchList<T>(path: string): Promise<T[]> {
    const sep = path.includes("?") ? "&" : "?";
    const res = await globalThis.fetch(`${this.baseUrl}${path}${sep}page=1`, {
      headers: { "PRIVATE-TOKEN": this.token },
    });
    if (!res.ok) throw new Error(`GitLab ${path} → ${res.status}`);
    return res.json() as Promise<T[]>;
  }
}
