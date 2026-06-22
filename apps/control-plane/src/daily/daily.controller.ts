import { Controller, Get, Query } from "@nestjs/common";
import { DailyService } from "./daily.service";

@Controller("api/daily")
export class DailyController {
  constructor(private readonly dailyService: DailyService) {}

  @Get()
  async getDaily(@Query("workspace_id") workspaceId?: string) {
    return this.dailyService.getDaily(workspaceId ?? "default");
  }
}
