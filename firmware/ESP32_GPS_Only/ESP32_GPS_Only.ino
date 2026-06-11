/**
 * ESP32 GPS Only — Test trước khi thêm DHT11 + MPU-6500
 *
 * Chỉ cần: ESP32 + NEO-6M GPS
 * Wiring:
 *   NEO-6M VCC -> ESP32 3.3V
 *   NEO-6M GND -> ESP32 GND
 *   NEO-6M TX  -> ESP32 GPIO16 (RX2)
 *   NEO-6M RX  -> ESP32 GPIO17 (TX2)
 *
 * Payload gửi lên: /api/telemetry/ingest
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <TinyGPS++.h>

// ============ CONFIG ============
const char* WIFI_SSID     = "YOUR_WIFI_SSID";      // <<< THAY
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";  // <<< THAY
const char* SERVER_URL    = "http://192.168.1.100:3001/api/telemetry/ingest"; // <<< THAY IP
const char* API_KEY       = "hardware-api-key-here"; // <<< THAY
const char* VEHICLE_ID    = "6a1fbe2d0275cae4b3c8af78";

#define GPS_RX 16
#define GPS_TX 17

HardwareSerial gpsSerial(2);
TinyGPSPlus gps;

const unsigned long POST_INTERVAL = 5000; // Gửi mỗi 5 giây
unsigned long lastPost = 0;

// ============ SETUP ============
void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n[ESP32] GPS Only Test Starting...");

  // GPS UART2
  gpsSerial.begin(9600, SERIAL_8N1, GPS_RX, GPS_TX);
  Serial.println("[GPS] NEO-6M init: RX=GPIO16, TX=GPIO17");

  // WiFi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("[WiFi] Connecting");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("[WiFi] Connected! IP: ");
  Serial.println(WiFi.localIP());
}

// ============ LOOP ============
void loop() {
  // Đọc GPS liên tục
  while (gpsSerial.available() > 0) {
    gps.encode(gpsSerial.read());
  }

  unsigned long now = millis();
  if (now - lastPost >= POST_INTERVAL) {
    lastPost = now;
    sendTelemetry();
  }
}

// ============ SEND ============
void sendTelemetry() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[HTTP] WiFi lost!");
    return;
  }

  StaticJsonDocument<512> doc;
  doc["vehicleId"] = VEHICLE_ID;
  doc["timestamp"] = getISO8601Time();

  JsonObject gpsObj = doc.createNestedObject("gps");
  if (gps.location.isValid()) {
    gpsObj["lat"]   = gps.location.lat();
    gpsObj["lng"]   = gps.location.lng();
    gpsObj["speed"] = gps.speed.kmph();
    Serial.printf("[GPS] Fix OK | lat=%.6f | lng=%.6f | spd=%.1f\n",
                  gps.location.lat(), gps.location.lng(), gps.speed.kmph());
  } else {
    // Chưa có sóng vệ tinh → dùng tọa độ mặc định
    gpsObj["lat"]   = 10.7769;
    gpsObj["lng"]   = 106.7009;
    gpsObj["speed"] = 0.0;
    Serial.println("[GPS] No fix yet — using default (SG center)");
  }

  String payload;
  serializeJson(doc, payload);

  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", API_KEY);

  int code = http.POST(payload);
  String resp = http.getString();
  http.end();

  if (code == 200 || code == 201) {
    Serial.println("[HTTP] Sent OK (" + String(code) + ")\n");
  } else {
    Serial.println("[HTTP] ERR " + String(code) + " | " + resp);
  }
}

// ============ UTILS ============
String getISO8601Time() {
  // TODO: dùng NTPClient trong production
  unsigned long sec = millis() / 1000;
  unsigned long mn  = sec / 60;
  unsigned long hr  = mn / 60;
  char buf[30];
  snprintf(buf, sizeof(buf), "2026-06-03T%02lu:%02lu:%02lu.000Z",
           (hr % 24) + 5, mn % 60, sec % 60);
  return String(buf);
}
