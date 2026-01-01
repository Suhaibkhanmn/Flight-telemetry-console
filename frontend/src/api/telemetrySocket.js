export class TelemetrySocket {
  constructor(url, { onTelemetry, onState, onError } = {}) {
    this.url = url;
    this.onTelemetry = onTelemetry;
    this.onState = onState;
    this.onError = onError;

    this.ws = null;
    this.isManualClose = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.baseDelayMs = 1000;
    this.timer = null;
  }

  connect() {
    if (this.ws?.readyState === WebSocket.OPEN || this.ws?.readyState === WebSocket.CONNECTING) {
      return;
    }

    this.isManualClose = false;
    this.onState?.('connecting');

    console.log(`[TelemetrySocket] Connecting to: ${this.url}`);

    try {
      this.ws = new WebSocket(this.url);

      this.ws.onopen = () => {
        console.log(`[TelemetrySocket] Connected successfully`);
        this.reconnectAttempts = 0;
        this.onState?.('connected');
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.onTelemetry?.(data);
        } catch (e) {
          this.onError?.(e);
        }
      };

      this.ws.onerror = (event) => {
        console.error('[TelemetrySocket] WebSocket error event:', event);
        console.error('[TelemetrySocket] WebSocket readyState:', this.ws?.readyState);
        console.error('[TelemetrySocket] WebSocket URL was:', this.url);

        let errorMsg;
        if (this.ws?.readyState === WebSocket.CLOSED) {
          errorMsg = 'WebSocket connection failed. Make sure backend is running: uvicorn backend.main:app --reload --port 8000';
        } else if (this.ws?.readyState === WebSocket.CONNECTING) {
          errorMsg = 'WebSocket connection timeout. Check if backend is accessible at http://localhost:8000/api/health';
        } else {
          errorMsg = 'WebSocket connection error. Check browser console (F12) for details.';
        }

        this.onError?.(new Error(errorMsg));
      };

      this.ws.onclose = (event) => {
        console.log(`[TelemetrySocket] WebSocket closed. Code: ${event.code}, Clean: ${event.wasClean}, Reason: ${event.reason || 'none'}`);
        console.log(`[TelemetrySocket] Was manual close: ${this.isManualClose}`);
        this.onState?.('disconnected');

        // If not a clean close and not manual, it's an error
        if (!event.wasClean && !this.isManualClose) {
          let errorMsg;
          if (event.code === 1006) {
            errorMsg = 'Connection refused. Backend is not running or not accessible. Start backend: uvicorn backend.main:app --reload --port 8000';
          } else if (event.code === 1000) {
            return;
          } else {
            errorMsg = `WebSocket closed unexpectedly (code: ${event.code}). Backend may have crashed or connection was blocked.`;
          }
          console.error('[TelemetrySocket] Connection error:', errorMsg);
          this.onError?.(new Error(errorMsg));
        }

        if (!this.isManualClose) {
          console.log(`[TelemetrySocket] Scheduling reconnect attempt ${this.reconnectAttempts + 1}/${this.maxReconnectAttempts}`);
          this.#scheduleReconnect();
        }
      };
    } catch (e) {
      this.onError?.(e);
      this.#scheduleReconnect();
    }
  }

  disconnect() {
    this.isManualClose = true;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.ws?.close();
    this.ws = null;
    this.onState?.('disconnected');
  }

  #scheduleReconnect() {
    this.reconnectAttempts += 1;
    const delay = Math.min(this.baseDelayMs * Math.pow(1.5, this.reconnectAttempts), 5000);

    console.log(`[TelemetrySocket] Reconnecting in ${delay}ms (Attempt ${this.reconnectAttempts})`);
    this.timer = setTimeout(() => this.connect(), delay);
  }
}
