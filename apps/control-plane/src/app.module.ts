import { Module } from "@nestjs/common";
import { WorkspacesModule } from "./workspaces/workspaces.module";
import { StoreModule } from "./store/store.module";
import { GitModule } from "./providers/git/git.module";
import { TicketsModule } from "./providers/tickets/tickets.module";
import { DailyModule } from "./daily/daily.module";
@Module({
  imports: [
    WorkspacesModule,
    StoreModule,
    GitModule,
    TicketsModule,
    DailyModule,
  ],
})
export class AppModule {}
