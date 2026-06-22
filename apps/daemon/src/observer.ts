import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

const POLL_INTERVAL_MS = 2000;

export interface Observer {
  stop: () => void;
}

export function startObserver(
  session_name: string,
  onOutput: (output: string) => void,
  onEnd: () => void,
): Observer {
  let active = true;
  let consecutive_failures = 0;

  const poll = async () => {
    if (!active) return;
    try {
      const { stdout } = await execAsync(
        `tmux capture-pane -t "${session_name}" -p -e`,
      );
      consecutive_failures = 0;
      onOutput(stdout);
    } catch {
      consecutive_failures++;
      if (consecutive_failures >= 3) {
        // session is gone
        active = false;
        onEnd();
        return;
      }
    }

    if (active) {
      setTimeout(poll, POLL_INTERVAL_MS);
    }
  };

  setTimeout(poll, POLL_INTERVAL_MS);

  return {
    stop: () => {
      active = false;
    },
  };
}
