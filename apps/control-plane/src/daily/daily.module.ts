import { Module } from "@nestjs/common";
import { DailyController } from "./daily.controller";
import { DailyService } from "./daily.service";
import { StoreModule } from "../store/store.module";
import { SessionsModule } from "../sessions/sessions.module";

@Module({
  imports: [StoreModule, SessionsModule],
  controllers: [DailyController],
  providers: [DailyService],
})
export class DailyModule {}
