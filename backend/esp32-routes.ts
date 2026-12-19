import express, { Request, Response, Router } from "express";
import { broadcast, getClientCount } from "./ws-broadcast";
import { analyzeReading } from "./collision-engine";
import {
  Direction,
  getRecentReadings,
  pushSensorReading,
  SensorReading,
} from "./store";

const router: Router = express.Router();
const VALID_DIRECTIONS: Direction[] = ["north", "south", "east", "west"];

/**
 * POST /api/esp32/sensor
 * Body: { deviceId, junctionId, direction, distance, speed, timestamp }
 */
router.post("/sensor", (req: Request, res: Response) => {
  const body = req.body || {};

  const junctionId = String(body.junctionId || "").trim();
  const direction = String(body.direction || "").toLowerCase() as Direction;
  const distance = Number(body.distance);
  const speed = Number(body.speed);

  if (!junctionId) {
    return res.status(400).json({ error: "junctionId is required" });
  }
  if (!VALID_DIRECTIONS.includes(direction)) {
    return res.status(400).json({
      error: `direction must be one of: ${VALID_DIRECTIONS.join(", ")}`,
    });
  }
  if (!Number.isFinite(distance) || distance < 0) {
    return res.status(400).json({ error: "distance must be a non-negative number" });
  }
  if (!Number.isFinite(speed) || speed < 0) {
    return res.status(400).json({ error: "speed must be a non-negative number" });
  }

  const reading: SensorReading = {
    deviceId: String(body.deviceId || "esp32-unknown"),
    junctionId,
    direction,
    distance,
    speed,
    timestamp: Number(body.timestamp) || Date.now(),
  };

  pushSensorReading(reading);
  broadcast({ type: "sensor", ...reading });

  const warning = analyzeReading(reading);
  if (warning) {
    broadcast(warning);
  }

  return res.json({
    received: true,
    broadcasted: true,
    clients: getClientCount(),
    warning: warning ? warning.severity : null,
  });
});

/**
 * GET /api/esp32/history?limit=50
 */
router.get("/history", (req: Request, res: Response) => {
  const limit = Math.min(Number(req.query.limit) || 50, 500);
  return res.json({ readings: getRecentReadings(limit) });
});

/**
 * GET /api/esp32/health
 */
router.get("/health", (_req: Request, res: Response) => {
  return res.json({
    status: "ok",
    clients: getClientCount(),
    timestamp: Date.now(),
  });
});

export default router;
