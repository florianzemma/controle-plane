import { Injectable, Logger, NotFoundException, BadGatewayException } from "@nestjs/common";
import { v4 as uuid } from "uuid";
import { Subject } from "rxjs";
import { filter, map } from "rxjs/operators";
import type { MessageEvent } from "@nestjs/common";
import type {
  AgentSession,
  SessionStartedEvent,
  SessionOutputEvent,
  SessionEndedEvent,
  SessionErrorEvent,
  DashboardSseEvent,
} from "@cockpit/shared";
import { InMemorySessionRepository } from "./session.repository";
import { DaemonWsService } from "../daemon/daemon-ws.service";

export interface OpenSessionDto {
  workspace_id: string;
  repo_path: string;
  ticket_id: string;
  task_type: "ticket" | "ci_failure" | "mr_review";
  context: string;
}

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);
  private readonly sseSubject = new Subject<{ workspace_id: string; event: DashboardSseEvent }>();

  streamForWorkspace(workspace_id: string) {
    return this.sseSubject.pipe(
      filter((msg) => msg.workspace_id === workspace_id),
      map((msg): MessageEvent => ({ data: JSON.stringify(msg.event) })),
    );
  }

  constructor(
    private readonly repo: InMemorySessionRepository,
    private readonly daemonWs: DaemonWsService,
  ) {
    this.daemonWs.onEvent((event) => {
      switch (event.type) {
        case "session_started":
          this.onSessionStarted(event);
          break;
        case "session_output":
          this.onSessionOutput(event);
          break;
        case "session_ended":
          this.onSessionEnded(event);
          break;
        case "session_error":
          this.onSessionError(event);
          break;
      }
    });
  }

  async openSession(dto: OpenSessionDto): Promise<AgentSession> {
    const sessionId = uuid();
    const now = new Date().toISOString();

    const session: AgentSession = {
      id: sessionId,
      workspace_id: dto.workspace_id,
      session_name: `task-${dto.ticket_id}`,
      ticket_id: dto.ticket_id,
      repo_path: dto.repo_path,
      status: "running",
      pid: null,
      output_excerpt: "",
      created_at: now,
      updated_at: now,
    };

    await this.repo.save(session);

    const sent = this.daemonWs.sendCommand(dto.workspace_id, {
      type: "open_session",
      session_id: sessionId,
      workspace_id: dto.workspace_id,
      repo_path: dto.repo_path,
      ticket_id: dto.ticket_id,
      task_type: dto.task_type,
      context: dto.context,
    });

    if (!sent) {
      await this.repo.update(sessionId, { status: "error" });
      throw new BadGatewayException(
        `No daemon connected for workspace ${dto.workspace_id}`,
      );
    }

    this.logger.log(`Session ${sessionId} queued — ticket: ${dto.ticket_id}`);
    return session;
  }

  async listSessions(workspace_id: string): Promise<AgentSession[]> {
    return this.repo.findAll(workspace_id);
  }

  async getSession(id: string): Promise<AgentSession> {
    const session = await this.repo.findById(id);
    if (!session) throw new NotFoundException(`Session ${id} not found`);
    return session;
  }

  private onSessionStarted(event: SessionStartedEvent): void {
    this.repo.update(event.session_id, {
      pid: event.pid,
      session_name: event.session_name,
      status: "running",
    });
    this.repo.findById(event.session_id).then((session) => {
      if (!session) return;
      this.sseSubject.next({
        workspace_id: session.workspace_id,
        event: {
          type: "session_updated",
          session_id: session.id,
          session_name: session.session_name,
          status: "running",
          ticket_id: session.ticket_id,
          updated_at: new Date().toISOString(),
        },
      });
    });
    this.logger.log(`Session started: ${event.session_name} (pid ${event.pid})`);
  }

  private stripAnsi(raw: string): string {
    // eslint-disable-next-line no-control-regex
    return raw.replace(/\x1B\[[0-9;]*[mGKHF]/g, "").replace(/\x1B\][^\x07]*\x07/g, "");
  }

  private onSessionOutput(event: SessionOutputEvent): void {
    this.repo.findByName(event.session_name).then((session) => {
      if (!session) return;
      const excerpt = this.stripAnsi(event.output).slice(-500);
      this.repo.update(session.id, { output_excerpt: excerpt });
      this.sseSubject.next({
        workspace_id: session.workspace_id,
        event: {
          type: "session_output",
          session_name: event.session_name,
          output: event.output,
          timestamp: new Date().toISOString(),
        },
      });
    });
  }

  private onSessionEnded(event: SessionEndedEvent): void {
    this.repo.update(event.session_id, { status: "done" });
    this.repo.findById(event.session_id).then((session) => {
      if (!session) return;
      this.sseSubject.next({
        workspace_id: session.workspace_id,
        event: {
          type: "session_updated",
          session_id: session.id,
          session_name: session.session_name,
          status: "done",
          ticket_id: session.ticket_id,
          updated_at: new Date().toISOString(),
        },
      });
    });
    this.logger.log(`Session ended: ${event.session_name} (exit ${event.exit_code ?? "?"} )`);
  }

  private onSessionError(event: SessionErrorEvent): void {
    this.repo.update(event.session_id, { status: "error" });
    this.repo.findById(event.session_id).then((session) => {
      if (!session) return;
      this.sseSubject.next({
        workspace_id: session.workspace_id,
        event: {
          type: "session_updated",
          session_id: session.id,
          session_name: session.session_name,
          status: "error",
          ticket_id: session.ticket_id,
          updated_at: new Date().toISOString(),
        },
      });
    });
    this.logger.error(`Session error: ${event.error}`);
  }
}
