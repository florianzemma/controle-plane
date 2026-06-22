import * as http from "http";
import { execSync, exec } from "child_process";

const PORT = parseInt(process.env["LAUNCHER_PORT"] ?? "3002", 10);
const TOKEN = process.env["LAUNCHER_TOKEN"] ?? "dev-token";
const REPOS_ROOT = process.env["REPOS_ROOT"] ?? `${process.env["HOME"]}/repos`;

interface LaunchBody {
  repo: string;
  branch: string;
  ticket: string;
}

function parseBody(req: http.IncomingMessage): Promise<LaunchBody> {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk: Buffer) => { raw += chunk.toString(); });
    req.on("end", () => {
      try { resolve(JSON.parse(raw) as LaunchBody); }
      catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}

function json(res: http.ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

function openIterm(repoPath: string, branch: string, ticket: string): void {
  try {
    execSync(`git -C "${repoPath}" fetch --quiet`);
    execSync(`git -C "${repoPath}" checkout "${branch}" --quiet`);
  } catch (err) {
    console.warn(`git checkout warning: ${(err as Error).message}`);
  }

  const prompt = `claude "Bosse sur ${ticket}"`;
  const script = `
    tell application "iTerm2"
      activate
      set newWindow to (create window with default profile)
      tell current session of newWindow
        write text "cd \\"${repoPath}\\" && ${prompt}"
      end tell
    end tell
  `;

  exec(`osascript -e '${script.replace(/'/g, "'\\''")}'`, (err) => {
    if (err) console.error("osascript error:", err.message);
  });
}

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");

  if (req.method === "OPTIONS") { res.writeHead(204); res.end(); return; }

  const auth = req.headers["authorization"] ?? "";
  if (auth !== `Bearer ${TOKEN}`) {
    json(res, 401, { error: "Unauthorized" });
    return;
  }

  if (req.method === "POST" && req.url === "/launch") {
    parseBody(req)
      .then(({ repo, branch, ticket }) => {
        if (!repo || !branch || !ticket) {
          json(res, 400, { error: "repo, branch and ticket are required" });
          return;
        }
        const repoPath = repo.startsWith("/") ? repo : `${REPOS_ROOT}/${repo}`;
        openIterm(repoPath, branch, ticket);
        json(res, 200, { ok: true });
      })
      .catch((err: Error) => json(res, 400, { error: err.message }));
    return;
  }

  json(res, 404, { error: "Not found" });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Launcher listening on http://127.0.0.1:${PORT}`);
  console.log(`REPOS_ROOT: ${REPOS_ROOT}`);
});
