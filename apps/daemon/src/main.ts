import { config } from "./config";
import { connect } from "./ws-client";

console.log("[daemon] Starting — workspace:", config.WORKSPACE_ID);
console.log("[daemon] Control plane:", config.CONTROL_PLANE_URL);
console.log("[daemon] CLAUDE_CONFIG_DIR:", config.CLAUDE_CONFIG_DIR);

connect();

process.on("SIGINT", () => {
  console.log("[daemon] Shutting down");
  process.exit(0);
});
