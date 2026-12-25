import { AppState, type AppStateStatus } from 'react-native';
import { apiRequest } from './api-client';
import { getWebSocketUrl } from './env';

export interface RealtimeEnvelope {
  event?: string;
  eventType?: string;
  payload?: Record<string, unknown>;
  data?: Record<string, unknown>;
}

type Listener = (msg: RealtimeEnvelope) => void;
type ReconnectListener = () => void;

export function computeReconnectDelayMs(
  attempt: number,
  randomFn: () => number = Math.random,
): number {
  const base = Math.min(1000 * Math.pow(2, Math.max(0, attempt)), 30000);
  const jitter = 0.75 + Math.max(0, Math.min(1, randomFn())) * 0.5;
  return Math.min(30000, Math.max(500, Math.round(base * jitter)));
}

/**
 * Ticket-authenticated WebSocket client matching MessagingGateway:
 * 1. Connect to /ws/messaging (NO query string — server rejects ?ticket= with 4400)
 * 2. Send { event: 'authenticate', data: { ticket } }
 * 3. After 'connection.established', subscribe to conversation rooms
 */
export class RealtimeClient {
  private ws: WebSocket | null = null;
  private connecting = false;
  private hasConnectedOnce = false;
  private listeners = new Set<Listener>();
  private reconnectListeners = new Set<ReconnectListener>();
  private subscribedConversations = new Set<string>();
  private authenticated = false;
  private stopped = false;
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private appStateSub: { remove: () => void } | null = null;

  start(): void {
    this.stopped = false;
    if (!this.appStateSub) {
      this.appStateSub = AppState.addEventListener('change', this.handleAppState);
    }
    void this.connect();
  }

  stop(): void {
    this.stopped = true;
    this.authenticated = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    this.appStateSub?.remove();
    this.appStateSub = null;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  subscribeConversation(conversationId: string): void {
    this.subscribedConversations.add(conversationId);
    if (this.ws && this.authenticated && this.ws.readyState === WebSocket.OPEN) {
      this.sendFrame('conversation.subscribe', { conversationId });
    }
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  onReconnect(listener: ReconnectListener): () => void {
    this.reconnectListeners.add(listener);
    return () => {
      this.reconnectListeners.delete(listener);
    };
  }

  private sendFrame(event: string, data: Record<string, unknown>): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ event, data }));
  }

  private handleAppState = (state: AppStateStatus) => {
    if (state === 'active' && !this.stopped && !this.ws) {
      this.reconnectAttempt = 0;
      void this.connect();
    }
  };

  private scheduleReconnect(): void {
    if (this.stopped || this.reconnectTimer) return;
    const delayMs = computeReconnectDelayMs(this.reconnectAttempt);
    this.reconnectAttempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.connect();
    }, delayMs);
  }

  private async connect(): Promise<void> {
    if (this.stopped || this.ws || this.connecting) return;
    this.connecting = true;
    try {
      const res = await apiRequest<{ ticket?: string; wsPath?: string }>(
        '/messaging/realtime/ticket',
        { method: 'POST', body: {} },
      );
      if (!res?.ticket || this.stopped) return;

      const wsPath = res.wsPath || '/ws/messaging';
      const socket = new WebSocket(`${getWebSocketUrl()}${wsPath}`);
      this.ws = socket;

      socket.onopen = () => {
        this.reconnectAttempt = 0;
        this.sendFrame('authenticate', { ticket: res.ticket });
      };

      socket.onmessage = (event) => {
        if (typeof event.data !== 'string') return;
        try {
          const parsed = JSON.parse(event.data) as RealtimeEnvelope;
          const eventName = parsed.event || parsed.eventType || '';

          if (eventName === 'connection.established') {
            const isReconnect = this.hasConnectedOnce;
            this.hasConnectedOnce = true;
            this.authenticated = true;
            this.subscribedConversations.forEach((convId) => {
              this.sendFrame('conversation.subscribe', { conversationId: convId });
            });
            if (this.pingTimer) clearInterval(this.pingTimer);
            this.pingTimer = setInterval(() => {
              this.sendFrame('ping', {});
            }, 25000);
            if (isReconnect) {
              this.reconnectListeners.forEach((listener) => listener());
            }
          }

          this.listeners.forEach((listener) => listener(parsed));
        } catch {
          // Ignore malformed frames
        }
      };

      socket.onclose = () => {
        this.authenticated = false;
        if (this.pingTimer) {
          clearInterval(this.pingTimer);
          this.pingTimer = null;
        }
        if (this.ws === socket) this.ws = null;
        this.scheduleReconnect();
      };

      socket.onerror = () => {
        socket.close();
      };
    } catch {
      this.scheduleReconnect();
    } finally {
      this.connecting = false;
    }
  }
}
