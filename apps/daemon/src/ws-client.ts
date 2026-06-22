import WebSocket from "ws";
import os from "os";
import { config } from "./config";
import {
  DaemonCommand,
  type DaemonEvent as DaemonEventType,
  type OpenSessionCommand,
  type CloseSessionCommand,
} from "@cockpit/shared";
import { openSession, closeSession } from "./session-manager";
import { startObserver } from "./observer";

const DAEMON_VERSION = "0.1.0";
const INITIAL_RETRY_MS = 1000;
const MAX_RETRY_MS = 30_000;

let retryDelay = INITIAL_RETRY_MS;
let ws: WebSocket | null = null;

function send(event: DaemonEventType): void {
  if (ws?.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(event));
  }
}

async function handleOpenSession(command: OpenSessionCommand): Promise<void> {
  try {
    const { session_name, pid } = await openSession(command);

    send({
      type: "session_started",
      session_id: command.session_id,
      session_name,
      workspace_id: command.workspace_id,
      ticket_id: command.ticket_id,
      pid,
    });

    startObserver(
      session_name,
      (output) => {
        send({
          type: "session_output",
          session_name,
          output,
          timestamp: new Date().toISOString(),
        });
      },
      () => {
        send({
          type: "session_ended",
          session_name,
          session_id: command.session_id,
        });
      },
    );
  } catch (err) {
    send({
      type: "session_error",
      session_id: command.session_id,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

async function handleCloseSession(command: CloseSessionCommand): Promise<void> {
  await closeSession(command.session_name);
}

function handleMessage(raw: string): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    console.warn("[daemon] Received non-JSON message");
    return;
  }

  const result = DaemonCommand.safeParse(parsed);
  if (!result.success) {
    console.warn("[daemon] Invalid command:", result.error.message);
    return;
  }

  const command = result.data;
  switch (command.type) {
    case "open_session":
      handleOpenSession(command);
      break;
    case "close_session":
      handleCloseSession(command);
      break;
  }
}

function scheduleReconnect(): void {
  console.log(`[daemon] Reconnecting in ${retryDelay}ms…`);
  setTimeout(() => {
    retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS);
    connect();
  }, retryDelay);
}

export function connect(): void {
  const url = `${config.CONTROL_PLANE_URL}/daemon?token=${config.DAEMON_TOKEN}`;
  console.log(`[daemon] Connecting to ${config.CONTROL_PLANE_URL}/daemon`);

  ws = new WebSocket(url);

  ws.on("open", () => {
    retryDelay = INITIAL_RETRY_MS;
    console.log("[daemon] Connected to control-plane");

    send({
      type: "daemon_ready",
      workspace_id: config.WORKSPACE_ID,
      daemon_version: DAEMON_VERSION,
      hostname: os.hostname(),
    });
  });

  ws.on("message", (data: WebSocket.RawData) => handleMessage(data.toString()));

  ws.on("close", (code: number, reason: Buffer) => {
    console.log(`[daemon] Disconnected (${code} ${reason.toString()})`);
    scheduleReconnect();
  });

  ws.on("error", (err: Error) => {
    console.error(`[daemon] WS error: ${err.message}`);
  });
}
