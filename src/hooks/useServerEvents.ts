"use client";

import { useEffect, useRef } from "react";
import { ChatMessageItem } from "@/types/calendar";

interface ServerEventCallbacks {
  onChat?: (groupId: string, messages: ChatMessageItem[]) => void;
  onPoll?: (groupId: string) => void;
  onEvents?: (groupId: string) => void;
}

export function useServerEvents(callbacks: ServerEventCallbacks) {
  // Keep callbacks in a ref so the effect doesn't re-run when they change
  const cbRef = useRef(callbacks);
  cbRef.current = callbacks;

  useEffect(() => {
    let es: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;

    function connect() {
      if (stopped) return;
      es = new EventSource("/api/stream");

      es.addEventListener("chat", (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data) as { groupId: string; messages: ChatMessageItem[] };
          cbRef.current.onChat?.(data.groupId, data.messages);
        } catch {}
      });

      es.addEventListener("poll", (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data) as { groupId: string };
          cbRef.current.onPoll?.(data.groupId);
        } catch {}
      });

      es.addEventListener("events", (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data) as { groupId: string };
          cbRef.current.onEvents?.(data.groupId);
        } catch {}
      });

      es.onerror = () => {
        es?.close();
        es = null;
        if (!stopped) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      };
    }

    connect();

    return () => {
      stopped = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      es?.close();
    };
  }, []); // only mount/unmount — callbacks stay stable via ref
}
