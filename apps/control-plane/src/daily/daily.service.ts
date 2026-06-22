import { Injectable } from "@nestjs/common";
import { MrStore } from "../store/mr.store";
import { TicketStore } from "../store/ticket.store";
import { InMemorySessionRepository } from "../sessions/session.repository";
import type { PullRequest, Ticket, AgentSession } from "@cockpit/shared";

export interface DailyView {
  ci_failures: PullRequest[];
  mrs_to_review: PullRequest[];
  my_mrs: PullRequest[];
  tickets: Ticket[];
  active_sessions: AgentSession[];
}

@Injectable()
export class DailyService {
  constructor(
    private readonly mrStore: MrStore,
    private readonly ticketStore: TicketStore,
    private readonly sessionRepo: InMemorySessionRepository,
  ) {}

  async getDaily(workspace_id: string): Promise<DailyView> {
    const allMrs = this.mrStore.findAll(workspace_id);
    const tickets = this.ticketStore.findAll(workspace_id);
    const sessions = await this.sessionRepo.findAll(workspace_id);

    return {
      ci_failures: allMrs.filter((mr) => mr.pipeline_status === "failed"),
      mrs_to_review: allMrs.filter((mr) => !mr.draft && mr.pipeline_status !== "failed"),
      my_mrs: allMrs.filter((mr) => mr.draft),
      tickets,
      active_sessions: sessions.filter((s) => s.status === "running"),
    };
  }
}
