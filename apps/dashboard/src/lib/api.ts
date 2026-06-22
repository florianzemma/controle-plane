import type { PullRequest, Ticket } from "@cockpit/shared";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

export interface CockpitView {
  myMrs: PullRequest[];
  pendingReview: PullRequest[];
  myTickets: Ticket[];
  brokenPipelines: PullRequest[];
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  view: (workspaceId = "default") =>
    get<CockpitView>(`/view?workspace_id=${workspaceId}`),
};
