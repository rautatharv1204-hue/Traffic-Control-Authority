/*
  Traffic Control Authority — ESP32 Sensor Node
  Sends junction sensor readings to the backend over WiFi.

  Wiring (example with HC-SR04 ultrasonic sensor):
    TRIG -> GPIO 5
    ECHO -> GPIO 18
    VCC  -> 5V
    GND  -> GND
*/

#include <WiFi.h>
#include <HTTPClient.h>

// ---- Configuration ----
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* SERVER_URL    = "http://192.168.1.100:3000/api/esp32/sensor";

const char* DEVICE_ID     = "esp32-junction-01";
const char* JUNCTION_ID   = "J-001";
const char* DIRECTION     = "north"; // north | south | east | west

// ---- Ultrasonic pins ----
const int TRIG_PIN = 5;
const int ECHO_PIN = 18;

// ---- Timing ----
const unsigned long SEND_INTERVAL_MS = 2000;
unsigned long lastSendTime = 0;

float lastDistance = 0;
unsigned long lastDistanceTime = 0;

// ---- Helpers ----
float readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH, 30000);
  if (duration == 0) return -1;

  float cm = duration * 0.0343 / 2.0;
  return cm;
}

float estimateSpeedKmh(float newDistanceCm) {
  unsigned long now = millis();

  if (lastDistanceTime == 0) {
    lastDistanceTime = now;
    lastDistance = newDistanceCm;
    return 0;
  }

  float dtSec = (now - lastDistanceTime) / 1000.0;
  if (dtSec <= 0.05) return 0;

  float deltaMeters = (lastDistance - newDistanceCm) / 100.0;

  lastDistance = newDistanceCm;
  lastDistanceTime = now;

  float speedMs = deltaMeters / dtSec;
  float speedKmh = speedMs * 3.6;

  if (speedKmh < 0) speedKmh = 0;
  if (speedKmh > 200) speedKmh = 200;
  return speedKmh;
}

void connectWiFi() {
  Serial.print("[WiFi] Connecting to ");
  Serial.println(WIFI_SSID);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 40) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println();
    Serial.print("[WiFi] Connected. IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println();
    Serial.println("[WiFi] Connection failed. Will retry.");
  }
}

bool sendReading(float distanceMeters, float speedKmh) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[HTTP] WiFi not connected");
    return false;
  }

  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(5000);

  String payload = "{";
  payload += "\"deviceId\":\"" + String(DEVICE_ID) + "\",";
  payload += "\"junctionId\":\"" + String(JUNCTION_ID) + "\",";
  payload += "\"direction\":\"" + String(DIRECTION) + "\",";
  payload += "\"distance\":" + String(distanceMeters, 1) + ",";
  payload += "\"speed\":" + String(speedKmh, 1) + ",";
  payload += "\"timestamp\":" + String(millis());
  payload += "}";

  int code = http.POST(payload);
  http.end();

  Serial.print("[HTTP] POST -> ");
  Serial.print(code);
  Serial.print(" | dist=");
  Serial.print(distanceMeters, 1);
  Serial.print("m speed=");
  Serial.print(speedKmh, 1);
  Serial.println("km/h");

  return code > 0 && code < 300;
}

void setup() {
  Serial.begin(115200);
  delay(200);

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);

  Serial.println();
  Serial.println("==========================================");
  Serial.println(" Traffic Control Authority — ESP32 Node");
  Serial.println("==========================================");

  connectWiFi();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
    delay(1000);
    return;
  }

  unsigned long now = millis();
  if (now - lastSendTime < SEND_INTERVAL_MS) {
    delay(50);
    return;
  }
  lastSendTime = now;

  float distanceCm = readDistanceCm();
  if (distanceCm < 0 || distanceCm > 400) {
    Serial.println("[Sensor] Out of range");
    return;
  }

  float distanceMeters = distanceCm / 100.0;
  float speedKmh = estimateSpeedKmh(distanceCm);

  sendReading(distanceMeters, speedKmh);
}
