import { Module } from "@nestjs/common";
import { DailyController } from "./daily.controller";
import { DailyService } from "./daily.service";
import { StoreModule } from "../store/store.module";

@Module({
  imports: [StoreModule],
  controllers: [DailyController],
  providers: [DailyService],
})
export class DailyModule {}
