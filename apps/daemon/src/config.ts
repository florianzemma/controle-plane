import { z } from "zod";

const ConfigSchema = z.object({
  CONTROL_PLANE_URL: z.string().url().default("ws://localhost:3001"),
  DAEMON_TOKEN: z.string().min(1).default("dev-token"),
  WORKSPACE_ID: z.string().min(1).default("default"),
  CLAUDE_CONFIG_DIR: z.string().default(`${process.env["HOME"] ?? "~"}/.claude`),
  // Optional extra dirs prepended to PATH (e.g. /opt/homebrew/bin on macOS)
  EXTRA_PATH: z.string().default(""),
  // Command to open the editor on a repo path, e.g. "code" or "" to skip.
  // On code-server the dashboard handles this via URL — set to empty.
  OPEN_EDITOR_CMD: z.string().default("code"),
});

export type Config = z.infer<typeof ConfigSchema>;

export const config = ConfigSchema.parse(process.env);
