import { useEffect, useRef, useCallback } from 'react';
import type { ClientMessage, ServerMessage } from '@shared/types';
import { useEcosystemStore } from '../store/ecosystemStore';

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const setState = useEcosystemStore((s) => s.setState);
  const setConnected = useEcosystemStore((s) => s.setConnected);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.hostname === 'localhost'
      ? `${window.location.hostname}:3001`
      : window.location.host;
    const wsUrl = `${protocol}//${host}/ws`;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
    };

    ws.onclose = () => {
      setConnected(false);
    };

    ws.onerror = () => {
      setConnected(false);
    };

    ws.onmessage = (event) => {
      try {
        const msg: ServerMessage = JSON.parse(event.data);
        if (msg.type === 'state_update' && msg.payload) {
          setState(msg.payload as any);
        }
      } catch {
        // ignore parse errors
      }
    };

    return () => {
      ws.close();
    };
  }, [setState, setConnected]);

  const send = useCallback((msg: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  return { send };
}
