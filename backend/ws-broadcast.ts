import { WebSocket, WebSocketServer } from "ws";

let clients: Set<WebSocket> = new Set();

export function initBroadcast(wss: WebSocketServer): void {
  wss.on("connection", (ws: WebSocket) => {
    clients.add(ws);
    console.log(`[WS] Client connected. Total clients: ${clients.size}`);

    ws.send(
      JSON.stringify({
        type: "hello",
        message: "Connected to Traffic Control Authority WebSocket",
        timestamp: Date.now(),
      })
    );

    ws.on("close", () => {
      clients.delete(ws);
      console.log(`[WS] Client disconnected. Total clients: ${clients.size}`);
    });

    ws.on("error", (err: Error) => {
      console.error("[WS] Client error:", err.message);
      clients.delete(ws);
    });
  });
}

export function broadcast(payload: unknown): void {
  const message = JSON.stringify(payload);
  let sent = 0;

  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
      sent++;
    }
  });

  if (sent > 0) {
    console.log(`[WS] Broadcast to ${sent} client(s):`, (payload as any)?.type || "unknown");
  }
}

export function getClientCount(): number {
  return clients.size;
}
