// In-memory data store for OTPs, tokens, and sensor history.
// In production, replace with Redis + PostgreSQL.

export interface OtpRecord {
  code: string;
  expires: number;
}

export interface SensorReading {
  deviceId: string;
  junctionId: string;
  direction: Direction;
  distance: number;
  speed: number;
  timestamp: number;
}

export type Direction = "north" | "south" | "east" | "west";

export const otpStore = new Map<string, OtpRecord>();
export const tokenStore = new Map<string, { email: string; issuedAt: number }>();
export const sensorHistory: SensorReading[] = [];
export const MAX_HISTORY = 500;

export function pushSensorReading(reading: SensorReading): void {
  sensorHistory.push(reading);
  if (sensorHistory.length > MAX_HISTORY) {
    sensorHistory.shift();
  }
}

export function getRecentReadings(limit = 50): SensorReading[] {
  return sensorHistory.slice(-limit);
}
