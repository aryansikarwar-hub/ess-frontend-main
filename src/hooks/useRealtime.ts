import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { env } from '@/config/environment';
import { readTokens } from '@/api/tokenStorage';
import { useNotificationStore } from '@/stores/notificationStore';
import type { AppNotification } from '@/types/notification';

/**
 * Realtime channel.
 *
 * The contract is a single multiplexed socket carrying typed events. Each event
 * invalidates the query keys it affects rather than pushing data into the cache
 * directly — that way a live update and a manual refetch converge on exactly
 * the same state, and a dropped socket degrades to normal polling instead of
 * silently serving stale data.
 *
 * With `VITE_USE_MOCKS=true` (and no `VITE_WS_URL`), a local interval emits
 * plausible events so the UI's live behaviour can be developed and demonstrated
 * before the backend exists.
 */
export type RealtimeEventType =
  | 'measurement.recorded'
  | 'test.status_changed'
  | 'alert.created'
  | 'prediction.updated'
  | 'ingestion.progress'
  | 'notification.created';

export interface RealtimeEvent<T = unknown> {
  type: RealtimeEventType;
  payload: T;
  emittedAt: string;
}

export type ConnectionState = 'connecting' | 'open' | 'closed' | 'simulated';

/** Which caches each event type makes stale. */
const INVALIDATION_MAP: Record<RealtimeEventType, string[][]> = {
  'measurement.recorded': [['measurements'], ['components']],
  'test.status_changed': [['lots'], ['dashboard']],
  'alert.created': [['risk'], ['dashboard']],
  'prediction.updated': [['predictions'], ['dashboard']],
  'ingestion.progress': [['ingestion']],
  'notification.created': [['notifications']],
};

const SIMULATED_EVENTS: RealtimeEventType[] = [
  'measurement.recorded',
  'prediction.updated',
  'ingestion.progress',
];

export function useRealtime(enabled = true): { state: ConnectionState; lastEvent: RealtimeEvent | null } {
  const queryClient = useQueryClient();
  const pushNotification = useNotificationStore((store) => store.pushNotification);
  const [state, setState] = useState<ConnectionState>('connecting');
  const [lastEvent, setLastEvent] = useState<RealtimeEvent | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const retryRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      setState('closed');
      return;
    }

    const handle = (event: RealtimeEvent) => {
      setLastEvent(event);
      INVALIDATION_MAP[event.type]?.forEach((key) => {
        queryClient.invalidateQueries({ queryKey: key });
      });
      if (event.type === 'notification.created') {
        pushNotification(event.payload as AppNotification);
      }
    };

    /* ---------------------------------------------------------------- */
    /* Simulated channel                                                */
    /* ---------------------------------------------------------------- */
    if (!env.wsUrl || env.useMocks) {
      setState('simulated');
      const timer = window.setInterval(() => {
        const type = SIMULATED_EVENTS[Math.floor(Math.random() * SIMULATED_EVENTS.length)] as RealtimeEventType;
        // Note: no cache invalidation here. Invalidating on a timer would make
        // the whole app refetch every few seconds for no reason; the simulated
        // channel exists to prove the wiring and drive the "live" indicator.
        setLastEvent({ type, payload: {}, emittedAt: new Date().toISOString() });
      }, 8_000);

      return () => window.clearInterval(timer);
    }

    /* ---------------------------------------------------------------- */
    /* Real channel                                                     */
    /* ---------------------------------------------------------------- */
    let disposed = false;
    let reconnectTimer = 0;

    const connect = () => {
      if (disposed) return;
      setState('connecting');

      const tokens = readTokens();
      const url = tokens ? `${env.wsUrl}?access_token=${encodeURIComponent(tokens.accessToken)}` : env.wsUrl;
      const socket = new WebSocket(url);
      socketRef.current = socket;

      socket.onopen = () => {
        retryRef.current = 0;
        setState('open');
      };

      socket.onmessage = (message) => {
        try {
          handle(JSON.parse(message.data as string) as RealtimeEvent);
        } catch {
          /* Ignore frames that are not valid platform events. */
        }
      };

      socket.onclose = () => {
        setState('closed');
        if (disposed) return;
        // Exponential backoff, capped at 30s, so a backend restart does not
        // turn into a reconnect storm from every open browser tab.
        retryRef.current += 1;
        const delay = Math.min(1000 * 2 ** retryRef.current, 30_000);
        reconnectTimer = window.setTimeout(connect, delay);
      };

      socket.onerror = () => socket.close();
    };

    connect();

    return () => {
      disposed = true;
      window.clearTimeout(reconnectTimer);
      socketRef.current?.close();
    };
  }, [enabled, queryClient, pushNotification]);

  return { state, lastEvent };
}
