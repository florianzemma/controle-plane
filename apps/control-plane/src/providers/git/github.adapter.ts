import type { PullRequest, PipelineStatus } from "@cockpit/shared";
import type { GitProvider } from "./git-provider.interface";

interface GithubPr {
  id: number;
  number: number;
  title: string;
  user: { login: string };
  head: { ref: string };
  base: { ref: string; repo: { id: number; full_name: string } };
  html_url: string;
  draft: boolean;
  updated_at: string;
  // check_runs_url is not in the PR payload; status comes from a separate call
}

interface GithubCheckRun {
  conclusion: string | null;
  status: string;
}

interface GithubCheckRunsResponse {
  check_runs: GithubCheckRun[];
}

function normalizeCiStatus(runs: GithubCheckRun[]): PipelineStatus | null {
  if (runs.length === 0) return null;
  if (runs.some((r) => r.conclusion === "failure")) return "failed";
  if (runs.some((r) => r.status === "in_progress")) return "running";
  if (runs.every((r) => r.conclusion === "success")) return "success";
  return "pending";
}

function toModel(pr: GithubPr, workspace_id: string, ciStatus: PipelineStatus | null): PullRequest {
  return {
    id: `${workspace_id}:gh:${pr.base.repo.id}:${pr.number}`,
    workspace_id,
    repo_id: String(pr.base.repo.id),
    provider_iid: pr.number,
    title: pr.title,
    author: pr.user.login,
    source_branch: pr.head.ref,
    target_branch: pr.base.ref,
    web_url: pr.html_url,
    draft: pr.draft,
    pipeline_status: ciStatus,
    updated_at: pr.updated_at,
  };
}

export class GitHubAdapter implements GitProvider {
  readonly name = "github";
  private readonly headers: Record<string, string>;

  constructor(token: string) {
    this.headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
  }

  async getPullRequests(workspace_id: string): Promise<PullRequest[]> {
    const prs = await this.fetchList<GithubPr>(
      "https://api.github.com/search/issues?q=is:pr+is:open+involves:@me&per_page=50",
    );

    return Promise.all(
      prs.map(async (pr) => {
        const ciStatus = await this.getCiStatus(pr).catch(() => null);
        return toModel(pr, workspace_id, ciStatus);
      }),
    );
  }

  private async getCiStatus(pr: GithubPr): Promise<PipelineStatus | null> {
    const repoName = pr.base.repo.full_name;
    const res = await globalThis.fetch(
      `https://api.github.com/repos/${repoName}/commits/${pr.head.ref}/check-runs`,
      { headers: this.headers },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as GithubCheckRunsResponse;
    return normalizeCiStatus(data.check_runs);
  }

  private async fetchList<T>(url: string): Promise<T[]> {
    const res = await globalThis.fetch(url, { headers: this.headers });
    if (!res.ok) throw new Error(`GitHub ${url} → ${res.status}`);
    const data = (await res.json()) as { items?: T[] } | T[];
    return Array.isArray(data) ? data : (data.items ?? []);
  }
}
