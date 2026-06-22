import type { Ticket } from "@cockpit/shared";
import type { TicketProvider } from "./ticket-provider.interface";

type Priority = Ticket["priority"];

interface JiraNode {
  type: string;
  text?: string;
  content?: JiraNode[];
}

interface JiraIssue {
  id: string;
  key: string;
  fields: {
    summary: string;
    description: { type: string; content: JiraNode[] } | null;
    status: { name: string };
    priority: { name: string };
    assignee: { displayName: string } | null;
    updated: string;
  };
}

interface JiraSearchResponse {
  issues: JiraIssue[];
}

function extractText(node: JiraNode): string {
  if (node.text) return node.text;
  if (node.content) return node.content.map(extractText).join(" ");
  return "";
}

function normalizePriority(name: string): Priority {
  const map: Record<string, Priority> = {
    Highest: "highest",
    High: "high",
    Medium: "medium",
    Low: "low",
    Lowest: "lowest",
  };
  return map[name] ?? "medium";
}

function toModel(issue: JiraIssue, workspace_id: string, baseUrl: string): Ticket {
  const description = issue.fields.description
    ? issue.fields.description.content.map(extractText).join("\n").trim()
    : "";

  return {
    id: `${workspace_id}:jira:${issue.key}`,
    workspace_id,
    provider_key: issue.key,
    title: issue.fields.summary,
    description,
    status: issue.fields.status.name,
    priority: normalizePriority(issue.fields.priority.name),
    assignee: issue.fields.assignee?.displayName ?? null,
    web_url: `${baseUrl}/browse/${issue.key}`,
    updated_at: issue.fields.updated,
  };
}

export class JiraAdapter implements TicketProvider {
  readonly name = "jira";
  private readonly auth: string;
  private readonly projectKey: string | undefined;

  constructor(
    private readonly baseUrl: string,
    email: string,
    token: string,
    projectKey?: string,
  ) {
    this.auth = Buffer.from(`${email}:${token}`).toString("base64");
    this.projectKey = projectKey;
  }

  async getAssignedTickets(workspace_id: string): Promise<Ticket[]> {
    const projectFilter = this.projectKey ? ` AND project = "${this.projectKey}"` : "";
    const jql = encodeURIComponent(
      `assignee = currentUser() AND resolution = Unresolved${projectFilter} ORDER BY priority ASC, updated DESC`,
    );

    const res = await globalThis.fetch(
      `${this.baseUrl}/rest/api/3/search?jql=${jql}&maxResults=50&fields=summary,description,status,priority,assignee,updated`,
      {
        headers: {
          Authorization: `Basic ${this.auth}`,
          Accept: "application/json",
        },
      },
    );

    if (!res.ok) throw new Error(`Jira API → ${res.status} ${res.statusText}`);
    const data = (await res.json()) as JiraSearchResponse;
    return data.issues.map((issue) => toModel(issue, workspace_id, this.baseUrl));
  }
}
