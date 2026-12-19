import { Direction, SensorReading } from "./store";

export interface CollisionWarning {
  type: "collision_warning";
  junctionId: string;
  direction: Direction;
  severity: "low" | "medium" | "high";
  message: string;
  timestamp: number;
}

const DIST_THRESHOLD = Number(process.env.COLLISION_DISTANCE_THRESHOLD || 50);
const SPEED_THRESHOLD = Number(process.env.COLLISION_SPEED_THRESHOLD || 30);

/**
 * Analyzes a sensor reading and returns a CollisionWarning if risk is detected.
 */
export function analyzeReading(reading: SensorReading): CollisionWarning | null {
  const { junctionId, direction, distance, speed, timestamp } = reading;

  if (distance <= 0) return null;

  const distanceRatio = distance / DIST_THRESHOLD;
  const speedRatio = speed / SPEED_THRESHOLD;

  let severity: "low" | "medium" | "high" | null = null;

  if (distance < DIST_THRESHOLD && speed > SPEED_THRESHOLD) {
    severity = "high";
  } else if (distance < DIST_THRESHOLD * 1.5 && speed > SPEED_THRESHOLD * 0.7) {
    severity = "medium";
  } else if (distance < DIST_THRESHOLD * 2.5 && speed > SPEED_THRESHOLD * 0.5) {
    severity = "low";
  }

  if (!severity) return null;

  const message =
    `Vehicle approaching from ${direction.toUpperCase()} ` +
    `at ${Math.round(speed)} km/h, ${Math.round(distance)} m from junction ` +
    `(risk ratio: dist=${distanceRatio.toFixed(2)}, speed=${speedRatio.toFixed(2)})`;

  return {
    type: "collision_warning",
    junctionId,
    direction,
    severity,
    message,
    timestamp: timestamp || Date.now(),
  };
}
