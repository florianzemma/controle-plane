import { Injectable } from "@nestjs/common";
import { createHash } from "crypto";
import type { Workspace } from "@cockpit/shared";

@Injectable()
export class WorkspacesService {
  private readonly workspaces: Map<string, Workspace> = new Map();

  constructor() {
    this.seed();
  }

  findById(id: string): Workspace | undefined {
    return this.workspaces.get(id);
  }

  findByDaemonToken(token: string): Workspace | undefined {
    const hash = createHash("sha256").update(token).digest("hex");
    for (const ws of this.workspaces.values()) {
      if (ws.daemon_token_hash === hash) return ws;
    }
    return undefined;
  }

  private seed(): void {
    const token = process.env["DAEMON_TOKEN"] ?? "dev-token";
    const workspaceId = process.env["WORKSPACE_ID"] ?? "default";
    const claudeConfigDir = process.env["CLAUDE_CONFIG_DIR"] ?? `${process.env["HOME"]}/.claude`;

    this.workspaces.set(workspaceId, {
      id: workspaceId,
      name: "Default Workspace",
      daemon_token_hash: createHash("sha256").update(token).digest("hex"),
      claude_config_dir: claudeConfigDir,
    });
  }
}
