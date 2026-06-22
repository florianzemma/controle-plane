import type { PullRequest, PipelineStatus } from "@cockpit/shared";
import type { GitProvider } from "./git-provider.interface";

interface GithubSearchItem {
  number: number;
  repository_url: string;
  pull_request: { url: string };
}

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
    repo_id: pr.base.repo.full_name,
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
    const [authored, reviewRequested] = await Promise.all([
      this.searchPrUrls("is:pr+is:open+author:@me"),
      this.searchPrUrls("is:pr+is:open+review-requested:@me"),
    ]);

    const uniqueUrls = [...new Set([...authored, ...reviewRequested])];

    const prs = await Promise.all(
      uniqueUrls.map((url) =>
        this.fetchPr(url).catch(() => null),
      ),
    );

    return Promise.all(
      prs
        .filter((pr): pr is GithubPr => pr !== null)
        .map(async (pr) => {
          const ciStatus = await this.getCiStatus(pr).catch(() => null);
          return toModel(pr, workspace_id, ciStatus);
        }),
    );
  }

  private async searchPrUrls(query: string): Promise<string[]> {
    const url = `https://api.github.com/search/issues?q=${query}&per_page=50`;
    const res = await globalThis.fetch(url, { headers: this.headers });
    if (!res.ok) throw new Error(`GitHub search → ${res.status}`);
    const data = (await res.json()) as { items: GithubSearchItem[] };
    return data.items.map((item) => item.pull_request.url);
  }

  private async fetchPr(url: string): Promise<GithubPr> {
    const res = await globalThis.fetch(url, { headers: this.headers });
    if (!res.ok) throw new Error(`GitHub PR ${url} → ${res.status}`);
    return res.json() as Promise<GithubPr>;
  }

  private async getCiStatus(pr: GithubPr): Promise<PipelineStatus | null> {
    const res = await globalThis.fetch(
      `https://api.github.com/repos/${pr.base.repo.full_name}/commits/${pr.head.ref}/check-runs`,
      { headers: this.headers },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as GithubCheckRunsResponse;
    return normalizeCiStatus(data.check_runs);
  }
}
