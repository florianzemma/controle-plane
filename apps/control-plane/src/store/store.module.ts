import { Module } from "@nestjs/common";
import { MrStore } from "./mr.store";
import { TicketStore } from "./ticket.store";

@Module({
  providers: [MrStore, TicketStore],
  exports: [MrStore, TicketStore],
})
export class StoreModule {}
