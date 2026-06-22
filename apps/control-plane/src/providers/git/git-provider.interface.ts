import type { PullRequest } from "@cockpit/shared";

export interface GitProvider {
  readonly name: string;
  getPullRequests(workspace_id: string): Promise<PullRequest[]>;
}

export const GIT_PROVIDER = Symbol("GIT_PROVIDER");
