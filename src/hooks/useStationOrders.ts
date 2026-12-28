"use client";

import { useCallback, useState } from "react";
import {
  useRealtimeBroadcast,
  type RealtimeConnectionStatus,
} from "@/hooks/useRealtimeChannel";
import {
  STATION_COUNTER_CHANNEL,
  STATION_EVENT_ORDERS_CHANGED,
  type StationRealtimePayload,
} from "@/lib/realtime/channels";
import type { StationOrderView } from "@/types/order";

interface UseStationOrdersOptions {
  initialOrders: StationOrderView[];
  initialError?: string | null;
}

export function useStationOrders({
  initialOrders,
  initialError = null,
}: UseStationOrdersOptions) {
  const [orders, setOrders] = useState<StationOrderView[]>(initialOrders);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/orders", { cache: "no-store" });
      const data = (await response.json()) as {
        orders?: StationOrderView[];
        error?: string;
      };

      if (!response.ok || !data.orders) {
        throw new Error(data.error ?? "Unable to load station orders.");
      }

      setOrders(data.orders);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to synchronize orders.",
      );
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const connectionStatus: RealtimeConnectionStatus =
    useRealtimeBroadcast<StationRealtimePayload>({
      topic: STATION_COUNTER_CHANNEL,
      event: STATION_EVENT_ORDERS_CHANGED,
      onMessage: () => {
        void refresh();
      },
      onResume: () => {
        void refresh();
      },
    });

  return {
    orders,
    setOrders,
    isRefreshing,
    error,
    setError,
    refresh,
    connectionStatus,
  };
}
