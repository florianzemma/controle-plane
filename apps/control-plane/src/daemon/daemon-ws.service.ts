import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { WebSocketServer, WebSocket } from "ws";
import { IncomingMessage, Server } from "http";
import { parse } from "url";
import {
  DaemonEvent,
  DaemonCommand,
  type DaemonEvent as DaemonEventType,
} from "@cockpit/shared";
import { WorkspacesService } from "../workspaces/workspaces.service";

type DaemonEventHandler = (event: DaemonEventType) => void;

interface DaemonConnection {
  ws: WebSocket;
  workspace_id: string;
  hostname: string;
  daemon_version: string;
}

@Injectable()
export class DaemonWsService implements OnModuleDestroy {
  private readonly logger = new Logger(DaemonWsService.name);
  private wss: WebSocketServer | null = null;
  private readonly connections = new Map<string, DaemonConnection>();
  private readonly eventHandlers: DaemonEventHandler[] = [];

  constructor(private readonly workspacesService: WorkspacesService) {}

  attachToHttpServer(server: Server): void {
    this.wss = new WebSocketServer({ noServer: true });

    server.on("upgrade", (req, socket, head) => {
      const pathname = new URL(req.url ?? "", `http://${req.headers.host}`).pathname;
      if (pathname !== "/daemon") {
        socket.destroy();
        return;
      }
      this.wss!.handleUpgrade(req, socket, head, (ws) => {
        this.wss!.emit("connection", ws, req);
      });
    });

    this.wss.on("connection", (ws: WebSocket, req: IncomingMessage) =>
      this.handleConnection(ws, req),
    );

    this.logger.log("Daemon WS handler attached at /daemon");
  }

  onEvent(handler: DaemonEventHandler): void {
    this.eventHandlers.push(handler);
  }

  sendCommand(workspace_id: string, command: DaemonCommand): boolean {
    const conn = this.connections.get(workspace_id);
    if (!conn || conn.ws.readyState !== WebSocket.OPEN) {
      this.logger.warn(`No daemon connected for workspace ${workspace_id}`);
      return false;
    }
    conn.ws.send(JSON.stringify(command));
    return true;
  }

  getConnectedDaemons(): string[] {
    return [...this.connections.keys()];
  }

  onModuleDestroy(): void {
    this.wss?.close();
  }

  private handleConnection(ws: WebSocket, req: IncomingMessage): void {
    const token = parse(req.url ?? "", true).query["token"];
    if (typeof token !== "string") {
      ws.close(1008, "Missing token");
      return;
    }

    const workspace = this.workspacesService.findByDaemonToken(token);
    if (!workspace) {
      ws.close(1008, "Invalid token");
      return;
    }

    this.connections.set(workspace.id, {
      ws,
      workspace_id: workspace.id,
      hostname: "unknown",
      daemon_version: "unknown",
    });

    this.logger.log(`Daemon connected — workspace: ${workspace.id}`);

    ws.on("message", (raw) => this.handleMessage(workspace.id, raw.toString()));

    ws.on("close", () => {
      this.connections.delete(workspace.id);
      this.logger.log(`Daemon disconnected — workspace: ${workspace.id}`);
    });

    ws.on("error", (err) => {
      this.logger.error(`Daemon WS error (${workspace.id}): ${err.message}`);
    });
  }

  private handleMessage(workspace_id: string, raw: string): void {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      this.logger.warn("Received non-JSON message from daemon");
      return;
    }

    const result = DaemonEvent.safeParse(parsed);
    if (!result.success) {
      this.logger.warn(`Invalid daemon event: ${result.error.message}`);
      return;
    }

    const event = result.data;

    if (event.type === "daemon_ready") {
      const conn = this.connections.get(workspace_id);
      if (conn) {
        conn.hostname = event.hostname;
        conn.daemon_version = event.daemon_version;
      }
      this.logger.log(
        `Daemon ready — workspace: ${workspace_id}, host: ${event.hostname}, v${event.daemon_version}`,
      );
    }

    this.eventHandlers.forEach((h) => h(event));
  }
}
