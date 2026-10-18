/**
 * useWebSocket — Real-time WebSocket connection hook
 *
 * Connects to the backend WebSocket endpoint (e.g. /ws/orders/{order_id})
 * and provides a declarative interface for connection state, messages, and
 * automatic reconnection with exponential backoff.
 *
 * Usage:
 *   const { status, lastMessage, send, connect, disconnect } = useWebSocket(
 *     '/ws/orders/FC-1234',
 *     { onMessage: (data) => console.log(data) }
 *   );
 *
 * The backend at ws://localhost:8000 expects the JWT token as a query param:
 *   ws://localhost:8000/ws/orders/{order_id}?token=<jwt>
 */
import { useEffect, useRef, useState, useCallback } from 'react';
import { getToken } from '../utils/session';

const BASE_WS_URL = (import.meta.env.VITE_WS_URL || 'wss://fmlbackend.onrender.com').replace(/\/+$/, '');
// Offline mock mode shares the same flag as api.js so WS and REST stay in sync.
const DEMO_MODE = import.meta.env.VITE_USE_MOCK === 'true' || import.meta.env.VITE_DEMO_MODE === 'true';

/** Reconnection delays (ms) */
const RECONNECT_DELAYS = [1000, 2000, 4000, 8000, 16000];

/**
 * @typedef {'disconnected'|'connecting'|'connected'|'error'} ConnectionStatus
 */

/**
 * @param {string} endpoint - WebSocket path (e.g. "/ws/orders/FC-1234")
 * @param {object} [opts]
 * @param {(data: any) => void} [opts.onMessage] - called when a message arrives
 * @param {boolean} [opts.autoConnect=false] - connect on mount
 * @param {number} [opts.reconnectAttempts=5] - max reconnect attempts
 * @returns {{
 *   status: ConnectionStatus,
 *   lastMessage: any,
 *   connect: () => void,
 *   disconnect: () => void,
 *   send: (data: any) => void,
 *   error: string | null,
 * }}
 */
export function useWebSocket(endpoint, opts = {}) {
  const {
    onMessage,
    autoConnect = false, // Don't auto-connect by default; caller manages
    reconnectAttempts = 5,
  } = opts;

  const wsRef = useRef(null);
  const reconnectCountRef = useRef(0);
  const reconnectTimerRef = useRef(null);
  const mountedRef = useRef(true);

  const [status, setStatus] = useState('disconnected');
  const [lastMessage, setLastMessage] = useState(null);
  const [error, setError] = useState(null);

  /** Build the full WebSocket URL with token.
   * NOTE: token-in-query leaks to logs/history. Backend should migrate to a
   * ticket/cookie or Sec-WebSocket-Protocol header; query kept for compat.
   */
  const buildUrl = useCallback(() => {
    const token = getToken();
    // Skip demo/mock tokens — they are not valid backend JWTs
    if (!token || token === 'demo-jwt-token' || token.startsWith('mock')) return null;
    if (!endpoint) return null;
    return `${BASE_WS_URL}${endpoint}?token=${encodeURIComponent(token)}`;
  }, [endpoint]);

  /** Disconnect the WebSocket */
  const disconnect = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.onopen = null;
      wsRef.current.onmessage = null;
      wsRef.current.onerror = null;
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
    setStatus('disconnected');
    reconnectCountRef.current = 0;
  }, []);

  /** Connect (or reconnect) the WebSocket */
  const connect = useCallback(() => {
    if (!mountedRef.current) return;
    if (DEMO_MODE) return; // no backend to connect to in offline demo mode

    const url = buildUrl();
    if (!url) {
      setError('No auth token available for WebSocket connection.');
      setStatus('error');
      return;
    }

    // Clean up any existing connection
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
    }

    setStatus('connecting');
    setError(null);

    try {
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!mountedRef.current) { ws.close(); return; }
        setStatus('connected');
        setError(null);
        reconnectCountRef.current = 0;
      };

      ws.onmessage = (event) => {
        if (!mountedRef.current) return;
        try {
          const data = JSON.parse(event.data);
          setLastMessage(data);
          if (onMessage) onMessage(data);
        } catch {
          // Non-JSON message — pass as-is
          setLastMessage(event.data);
          if (onMessage) onMessage(event.data);
        }
      };

      ws.onerror = () => {
        if (!mountedRef.current) return;
        setError('WebSocket connection error.');
        setStatus('error');
      };

      ws.onclose = (event) => {
        if (!mountedRef.current) return;
        setStatus('disconnected');

        // Attempt reconnection if not intentionally closed
        if (!event.wasClean && reconnectCountRef.current < reconnectAttempts) {
          const delay = RECONNECT_DELAYS[Math.min(reconnectCountRef.current, RECONNECT_DELAYS.length - 1)];
          reconnectCountRef.current += 1;
          console.warn(
            `[useWebSocket] Reconnecting in ${delay}ms (attempt ${reconnectCountRef.current}/${reconnectAttempts})...`
          );
          reconnectTimerRef.current = setTimeout(() => {
            if (mountedRef.current) connect();
          }, delay);
        }
      };
    } catch (err) {
      setError(`Failed to create WebSocket: ${err.message}`);
      setStatus('error');
    }
  }, [buildUrl, reconnectAttempts, onMessage]);

  // Auto-connect on mount if enabled
  useEffect(() => {
    if (!autoConnect) return;
    connect();
    return () => disconnect();
  }, [autoConnect, connect, disconnect]);

  /** Send a message */
  const send = useCallback((data) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(typeof data === 'string' ? data : JSON.stringify(data));
    } else {
      console.warn('[useWebSocket] Cannot send — socket not open.');
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      disconnect();
    };
  }, [disconnect]);

  return { status, lastMessage, error, connect, disconnect, send };
}

/**
 * Hook to listen to real-time vendor order alerts (/ws/vendor/orders)
 */
export function useVendorOrdersWebSocket(opts = {}) {
  return useWebSocket('/ws/vendor/orders', { autoConnect: true, ...opts });
}

/**
 * Hook for riders to receive assigned dispatch tasks (/ws/rider/dispatch)
 */
export function useRiderDispatchWebSocket(opts = {}) {
  return useWebSocket('/ws/rider/dispatch', { autoConnect: true, ...opts });
}

/**
 * Hook for riders to receive open pool delivery offers (/ws/rider/pool)
 */
export function useRiderPoolWebSocket(opts = {}) {
  return useWebSocket('/ws/rider/pool', { autoConnect: true, ...opts });
}

export default useWebSocket;

