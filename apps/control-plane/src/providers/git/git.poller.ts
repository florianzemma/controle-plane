import { Injectable, Logger, Inject, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { MrStore } from "../../store/mr.store";
import { GIT_PROVIDER, type GitProvider } from "./git-provider.interface";

const POLL_INTERVAL_MS = 2 * 60 * 1000;

@Injectable()
export class GitPoller implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GitPoller.name);
  private timer: NodeJS.Timeout | null = null;
  private readonly workspaceId: string;

  constructor(
    @Inject(GIT_PROVIDER) private readonly provider: GitProvider | null,
    private readonly mrStore: MrStore,
  ) {
    this.workspaceId = process.env["WORKSPACE_ID"] ?? "default";
  }

  onModuleInit(): void {
    if (!this.provider) {
      this.logger.warn("No Git provider configured — skipping (set GIT_PROVIDER + credentials)");
      return;
    }
    this.logger.log(`Git provider: ${this.provider.name}`);
    this.poll();
    this.timer = setInterval(() => this.poll(), POLL_INTERVAL_MS);
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private async poll(): Promise<void> {
    if (!this.provider) return;
    try {
      const prs = await this.provider.getPullRequests(this.workspaceId);
      this.mrStore.upsertMany(prs);
      this.logger.log(`Polled ${this.provider.name}: ${prs.length} PRs`);
    } catch (err) {
      this.logger.error(`Git poll failed (${this.provider.name}): ${(err as Error).message}`);
    }
  }
}
