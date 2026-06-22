import type { Ticket } from "@cockpit/shared";

export interface TicketProvider {
  readonly name: string;
  getAssignedTickets(workspace_id: string): Promise<Ticket[]>;
}

export const TICKET_PROVIDER = Symbol("TICKET_PROVIDER");
