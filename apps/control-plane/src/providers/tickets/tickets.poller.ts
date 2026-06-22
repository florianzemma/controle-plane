import { Injectable, Logger, Inject, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { TicketStore } from "../../store/ticket.store";
import { TICKET_PROVIDER, type TicketProvider } from "./ticket-provider.interface";

const POLL_INTERVAL_MS = 2 * 60 * 1000;

@Injectable()
export class TicketsPoller implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TicketsPoller.name);
  private timer: NodeJS.Timeout | null = null;
  private readonly workspaceId: string;

  constructor(
    @Inject(TICKET_PROVIDER) private readonly provider: TicketProvider | null,
    private readonly ticketStore: TicketStore,
  ) {
    this.workspaceId = process.env["WORKSPACE_ID"] ?? "default";
  }

  onModuleInit(): void {
    if (!this.provider) {
      this.logger.warn("No ticket provider configured — skipping (set TICKET_PROVIDER + credentials)");
      return;
    }
    this.logger.log(`Ticket provider: ${this.provider.name}`);
    this.poll();
    this.timer = setInterval(() => this.poll(), POLL_INTERVAL_MS);
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async poll(): Promise<void> {
    if (!this.provider) return;
    try {
      const tickets = await this.provider.getAssignedTickets(this.workspaceId);
      this.ticketStore.upsertMany(tickets);
      this.logger.log(`Polled ${this.provider.name}: ${tickets.length} tickets`);
    } catch (err) {
      this.logger.error(`Tickets poll failed (${this.provider.name}): ${(err as Error).message}`);
    }
  }
}
