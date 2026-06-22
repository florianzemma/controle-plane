import { Injectable } from "@nestjs/common";
import type { PullRequest } from "@cockpit/shared";

@Injectable()
export class MrStore {
  private readonly mrs = new Map<string, PullRequest>();

  upsert(mr: PullRequest): void {
    this.mrs.set(mr.id, mr);
  }

  upsertMany(mrs: PullRequest[]): void {
    mrs.forEach((mr) => this.upsert(mr));
  }

  findAll(workspace_id: string): PullRequest[] {
    return [...this.mrs.values()]
      .filter((mr) => mr.workspace_id === workspace_id)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  findCiFailures(workspace_id: string): PullRequest[] {
    return this.findAll(workspace_id).filter(
      (mr) => mr.pipeline_status === "failed",
    );
  }
}
