import { Module } from "@nestjs/common";
import { GitPoller } from "./git.poller";
import { GitLabAdapter } from "./gitlab.adapter";
import { GitHubAdapter } from "./github.adapter";
import { GIT_PROVIDER } from "./git-provider.interface";
import { StoreModule } from "../../store/store.module";

function createGitProvider() {
  const provider = process.env["GIT_PROVIDER"];
  switch (provider) {
    case "gitlab": {
      const url = process.env["GITLAB_URL"];
      const token = process.env["GITLAB_TOKEN"];
      if (!url || !token) return null;
      return new GitLabAdapter(url, token);
    }
    case "github": {
      const token = process.env["GITHUB_TOKEN"];
      if (!token) return null;
      return new GitHubAdapter(token);
    }
    default:
      return null;
  }
}

@Module({
  imports: [StoreModule],
  providers: [
    {
      provide: GIT_PROVIDER,
      useFactory: createGitProvider,
    },
    GitPoller,
  ],
})
export class GitModule {}
