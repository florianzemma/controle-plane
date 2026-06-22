import { Injectable } from "@nestjs/common";
import type { Ticket } from "@cockpit/shared";

@Injectable()
export class TicketStore {
  private readonly tickets = new Map<string, Ticket>();

  upsert(ticket: Ticket): void {
    this.tickets.set(ticket.id, ticket);
  }

  upsertMany(tickets: Ticket[]): void {
    tickets.forEach((t) => this.upsert(t));
  }

  findAll(workspace_id: string): Ticket[] {
    const priorityOrder: Record<string, number> = {
      highest: 0,
      high: 1,
      medium: 2,
      low: 3,
      lowest: 4,
    };
    return [...this.tickets.values()]
      .filter((t) => t.workspace_id === workspace_id)
      .sort((a, b) => (priorityOrder[a.priority] ?? 5) - (priorityOrder[b.priority] ?? 5));
  }
}
