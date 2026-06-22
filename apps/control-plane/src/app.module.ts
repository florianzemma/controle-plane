import { Module } from "@nestjs/common";
import { WorkspacesModule } from "./workspaces/workspaces.module";
import { DaemonModule } from "./daemon/daemon.module";
import { SessionsModule } from "./sessions/sessions.module";
import { StoreModule } from "./store/store.module";
import { GitModule } from "./providers/git/git.module";
import { TicketsModule } from "./providers/tickets/tickets.module";
import { DailyModule } from "./daily/daily.module";

@Module({
  imports: [
    WorkspacesModule,
    DaemonModule,
    SessionsModule,
    StoreModule,
    GitModule,
    TicketsModule,
    DailyModule,
  ],
})
export class AppModule {}
