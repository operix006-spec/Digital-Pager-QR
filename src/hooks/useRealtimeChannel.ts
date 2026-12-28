"use client";

import { useEffect, useRef, useState } from "react";
import {
  getBrowserSupabaseClient,
  isBrowserSupabaseConfigured,
} from "@/lib/supabase/browser";

export type RealtimeConnectionStatus =
  | "connecting"
  | "live"
  | "offline"
  | "unconfigured";

interface UseRealtimeBroadcastOptions<TPayload> {
  topic: string | null;
  event: string;
  onMessage: (payload: TPayload) => void;
  onResume?: () => void;
}

/**
 * Subscribes to a Supabase Realtime Broadcast topic with automatic cleanup and
 * mobile-friendly visibility/reconnect resynchronization.
 */
export function useRealtimeBroadcast<TPayload>({
  topic,
  event,
  onMessage,
  onResume,
}: UseRealtimeBroadcastOptions<TPayload>): RealtimeConnectionStatus {
  const configured = isBrowserSupabaseConfigured();
  const [connectionState, setConnectionState] = useState<{
    topic: string;
    status: "live" | "offline";
  } | null>(null);

  const onMessageRef = useRef(onMessage);
  const onResumeRef = useRef(onResume);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    onResumeRef.current = onResume;
  }, [onResume]);

  useEffect(() => {
    if (!topic || !configured) {
      return;
    }

    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      return;
    }

    const channel = supabase
      .channel(topic)
      .on("broadcast", { event }, (message) => {
        if (message && typeof message === "object" && "payload" in message) {
          onMessageRef.current(message.payload as TPayload);
        }
      })
      .subscribe((subStatus) => {
        if (subStatus === "SUBSCRIBED") {
          setConnectionState({ topic, status: "live" });
        } else if (
          subStatus === "CHANNEL_ERROR" ||
          subStatus === "TIMED_OUT" ||
          subStatus === "CLOSED"
        ) {
          setConnectionState({ topic, status: "offline" });
        }
      });

    const handleResume = () => {
      if (document.visibilityState === "visible") {
        onResumeRef.current?.();
      }
    };

    const handleOnline = () => {
      onResumeRef.current?.();
    };

    document.addEventListener("visibilitychange", handleResume);
    window.addEventListener("online", handleOnline);

    return () => {
      document.removeEventListener("visibilitychange", handleResume);
      window.removeEventListener("online", handleOnline);
      void supabase.removeChannel(channel);
    };
  }, [topic, event, configured]);

  if (!topic || !configured) {
    return "unconfigured";
  }

  if (connectionState?.topic === topic) {
    return connectionState.status;
  }

  return "connecting";
}
