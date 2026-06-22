import { Module } from "@nestjs/common";
import { SessionsController } from "./sessions.controller";
import { SessionsService } from "./sessions.service";
import { InMemorySessionRepository } from "./session.repository";
import { DaemonModule } from "../daemon/daemon.module";

@Module({
  imports: [DaemonModule],
  controllers: [SessionsController],
  providers: [SessionsService, InMemorySessionRepository],
  exports: [SessionsService, InMemorySessionRepository],
})
export class SessionsModule {}
