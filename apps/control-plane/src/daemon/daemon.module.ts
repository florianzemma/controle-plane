import { Module } from "@nestjs/common";
import { DaemonWsService } from "./daemon-ws.service";
import { WorkspacesModule } from "../workspaces/workspaces.module";

@Module({
  imports: [WorkspacesModule],
  providers: [DaemonWsService],
  exports: [DaemonWsService],
})
export class DaemonModule {}
