import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import cors from "cors";
import { WebSocketServer } from "ws";

import authRoutes from "./auth";
import esp32Routes from "./esp32-routes";
import { initBroadcast } from "./ws-broadcast";

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Serve the frontend statically
app.use(express.static(path.join(__dirname, "..", "frontend")));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/esp32", esp32Routes);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "traffic-control-authority", ts: Date.now() });
});

// Redirect root to login page
app.get("/", (_req, res) => {
  res.redirect("/index.html");
});

initBroadcast(wss);

const PORT = Number(process.env.PORT || 3000);
server.listen(PORT, () => {
  console.log(`\n[TCA] Server running at http://localhost:${PORT}`);
  console.log(`[TCA] WebSocket endpoint: ws://localhost:${PORT}/ws`);
  console.log(`[TCA] ESP32 endpoint  : POST http://localhost:${PORT}/api/esp32/sensor\n`);
});
