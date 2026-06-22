import { Injectable } from "@nestjs/common";
import { MrStore } from "../store/mr.store";
import { TicketStore } from "../store/ticket.store";
import type { PullRequest, Ticket } from "@cockpit/shared";

export interface CockpitView {
  myMrs: PullRequest[];
  pendingReview: PullRequest[];
  myTickets: Ticket[];
  pipelines: PullRequest[];
}

@Injectable()
export class DailyService {
  private readonly myUsername = process.env["GIT_USERNAME"] ?? "";

  constructor(
    private readonly mrStore: MrStore,
    private readonly ticketStore: TicketStore,
  ) {}

  getView(workspace_id: string): CockpitView {
    const allMrs = this.mrStore.findAll(workspace_id);
    const myTickets = this.ticketStore.findAll(workspace_id);

    const isMine = (mr: PullRequest) =>
      this.myUsername ? mr.author === this.myUsername : true;

    return {
      myMrs: allMrs.filter((mr) => isMine(mr)),
      pendingReview: allMrs.filter((mr) => !isMine(mr)),
      myTickets,
      pipelines: allMrs.filter(
        (mr) => isMine(mr) && mr.pipeline_status !== null,
      ),
    };
  }
}
