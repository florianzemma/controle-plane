import type { AgentSession, PullRequest, Ticket } from "@cockpit/shared";

const BASE = "/api";

export interface DailyView {
  ci_failures: PullRequest[];
  mrs_to_review: PullRequest[];
  my_mrs: PullRequest[];
  tickets: Ticket[];
  active_sessions: AgentSession[];
}

export interface OpenSessionRequest {
  workspace_id: string;
  repo_path: string;
  ticket_id: string;
  task_type: "ticket" | "ci_failure" | "mr_review";
  context: string;
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  daily: (workspaceId = "default") =>
    get<DailyView>(`/daily?workspace_id=${workspaceId}`),

  sessions: (workspaceId = "default") =>
    get<{ sessions: AgentSession[] }>(`/sessions?workspace_id=${workspaceId}`),

  openSession: (body: OpenSessionRequest) =>
    fetch(`${BASE}/sessions/open`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then((r) => r.json()),
};
