import { Injectable } from "@nestjs/common";
import type { Workspace } from "@cockpit/shared";

@Injectable()
export class WorkspacesService {
  private readonly workspaces: Map<string, Workspace> = new Map([
    ["default", {
      id: "default",
      name: "Default Workspace",
      token_hash: process.env["LAUNCHER_TOKEN"] ?? "dev-token",
    }],
  ]);

  findById(id: string): Workspace | undefined {
    return this.workspaces.get(id);
  }
}
