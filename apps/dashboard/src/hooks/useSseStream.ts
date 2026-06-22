"use client";
import { useEffect, useRef, useCallback } from "react";
import type { DashboardSseEvent } from "@cockpit/shared";

export function useSseStream(
  workspaceId: string,
  onEvent: (event: DashboardSseEvent) => void,
) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const connect = useCallback(() => {
    const es = new EventSource(`/api/sessions/stream?workspace_id=${workspaceId}`);

    es.onmessage = (e: MessageEvent<string>) => {
      try {
        const parsed: unknown = JSON.parse(e.data);
        // Basic discriminated union check before passing upstream
        if (typeof parsed === "object" && parsed !== null && "type" in parsed) {
          onEventRef.current(parsed as DashboardSseEvent);
        }
      } catch {
        // ignore malformed frames
      }
    };

    es.onerror = () => {
      es.close();
      // Reconnect after 3s on error (EventSource does it natively but only for network errors)
      setTimeout(connect, 3_000);
    };

    return es;
  }, [workspaceId]);

  useEffect(() => {
    const es = connect();
    return () => es.close();
  }, [connect]);
}
