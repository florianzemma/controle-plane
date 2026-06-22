import { Controller, Get, Query } from "@nestjs/common";
import { DailyService } from "./daily.service";

@Controller("api/view")
export class DailyController {
  constructor(private readonly dailyService: DailyService) {}

  @Get()
  getView(@Query("workspace_id") workspaceId?: string) {
    return this.dailyService.getView(workspaceId ?? "default");
  }
}
