import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Query,
  Sse,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { z } from "zod";
import { SessionsService } from "./sessions.service";

const OpenSessionBody = z.object({
  workspace_id: z.string().min(1),
  repo_path: z.string().min(1),
  ticket_id: z.string().min(1),
  task_type: z.enum(["ticket", "ci_failure", "mr_review"]).default("ticket"),
  context: z.string().min(1),
});

@Controller("api/sessions")
export class SessionsController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Post("open")
  @HttpCode(HttpStatus.CREATED)
  async openSession(@Body() body: unknown) {
    const dto = OpenSessionBody.parse(body);
    const session = await this.sessionsService.openSession(dto);
    return { ok: true, session };
  }

  @Get()
  async listSessions(@Query("workspace_id") workspaceId: string) {
    const sessions = await this.sessionsService.listSessions(
      workspaceId ?? "default",
    );
    return { sessions };
  }

  @Sse("stream")
  streamSessions(@Query("workspace_id") workspaceId: string) {
    return this.sessionsService.streamForWorkspace(workspaceId ?? "default");
  }

  @Get(":id")
  async getSession(@Param("id") id: string) {
    return this.sessionsService.getSession(id);
  }
}
