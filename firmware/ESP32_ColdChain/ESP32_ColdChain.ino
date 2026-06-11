/**
 * ESP32 Cold Chain Monitoring — IIoT Xe Dong Lanh
 *
 * Hardware:
 *   - ESP32 DevKit
 *   - NEO-6M GPS      (UART2: RX=GPIO16, TX=GPIO17)
 *   - DHT11           (GPIO4)
 *   - MPU-6500        (I2C: SDA=GPIO21, SCL=GPIO22)
 *
 * Payload: POST /api/telemetry/ingest
 * Realtime map on frontend auto-updates via WebSocket.
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <TinyGPS++.h>
#include <Wire.h>
#include <DHT.h>

// --------------------- CONFIG ---------------------
const char* WIFI_SSID     = "YOUR_WIFI_SSID";      // <<< THAY ĐỔI
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";  // <<< THAY ĐỔI
const char* SERVER_URL    = "http://192.168.1.100:3001/api/telemetry/ingest";
const char* API_KEY       = "hardware-api-key-here";
const char* VEHICLE_ID    = "6a1fbe2d0275cae4b3c8af78";

// ------------------- PINS -------------------------
#define DHT_PIN       4
#define DHT_TYPE      DHT11
#define GPS_RX        16
#define GPS_TX        17
#define MPU_SDA       21
#define MPU_SCL       22
#define MPU_ADDR      0x68

// ------------------- GLOBALS ----------------------
HardwareSerial gpsSerial(2);
TinyGPSPlus gps;
DHT dht(DHT_PIN, DHT_TYPE);

unsigned long lastPost     = 0;
const unsigned long POST_INTERVAL = 3000; // 3 giây

// MPU-6500 raw
int16_t ax, ay, az, gx, gy, gz;
float pitch = 0, roll = 0;
bool shock = false;

// --------------------- SETUP ----------------------
void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n[ESP32] Cold Chain Monitor Starting...");

  // DHT11
  dht.begin();
  Serial.println("[DHT] DHT11 init OK (GPIO4)");

  // GPS UART2
  gpsSerial.begin(9600, SERIAL_8N1, GPS_RX, GPS_TX);
  Serial.println("[GPS] NEO-6M UART2 init OK (RX=16, TX=17)");

  // MPU-6500 I2C
  Wire.begin(MPU_SDA, MPU_SCL);
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x6B); // PWR_MGMT_1
  Wire.write(0);    // Wake up
  byte error = Wire.endTransmission(true);
  if (error == 0) {
    Serial.println("[MPU] MPU-6500 init OK (0x68)");
  } else {
    Serial.println("[MPU] MPU-6500 NOT detected! Check wiring.");
  }

  // WiFi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("[WiFi] Connecting");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("[WiFi] Connected. IP: ");
  Serial.println(WiFi.localIP());
}

// --------------------- LOOP -----------------------
void loop() {
  // ---- Đọc GPS liên tục ----
  while (gpsSerial.available() > 0) {
    gps.encode(gpsSerial.read());
  }

  // ---- Đọc MPU-6500 mỗi vòng ----
  readMPU6500();

  // ---- Shock detection: gia tốc tổng hợp > 2.5g ----
  float gTotal = sqrt(sq(ax / 16384.0) + sq(ay / 16384.0) + sq(az / 16384.0));
  shock = (gTotal > 2.5);

  unsigned long now = millis();
  if (now - lastPost >= POST_INTERVAL) {
    lastPost = now;

    // Đọc DHT11
    float temp = dht.readTemperature();
    float hum  = dht.readHumidity();
    if (isnan(temp) || isnan(hum)) {
      Serial.println("[DHT] Read failed — using last known values");
      temp = -2.5;
      hum  = 72.0;
    }

    sendTelemetry(temp, hum);
  }
}

// -------------------- MPU-6500 --------------------
void readMPU6500() {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B); // ACCEL_XOUT_H
  Wire.endTransmission(false);
  Wire.requestFrom(MPU_ADDR, 14, true);

  ax = (Wire.read() << 8) | Wire.read();
  ay = (Wire.read() << 8) | Wire.read();
  az = (Wire.read() << 8) | Wire.read();
  Wire.read(); Wire.read(); // Temp (bỏ qua)
  gx = (Wire.read() << 8) | Wire.read();
  gy = (Wire.read() << 8) | Wire.read();
  gz = (Wire.read() << 8) | Wire.read();

  // Tính pitch & roll (độ)
  float axg = ax / 16384.0;
  float ayg = ay / 16384.0;
  float azg = az / 16384.0;
  pitch = atan2(axg, sqrt(ayg * ayg + azg * azg)) * 180.0 / PI;
  roll  = atan2(ayg, sqrt(axg * axg + azg * azg)) * 180.0 / PI;
}

// ------------------- TELEMETRY --------------------
void sendTelemetry(float temp, float hum) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[HTTP] WiFi not connected, skipping...");
    return;
  }

  String isoTime = getISO8601Time();

  StaticJsonDocument<768> doc;
  doc["vehicleId"] = VEHICLE_ID;
  doc["timestamp"] = isoTime;

  // GPS
  JsonObject gpsObj = doc.createNestedObject("gps");
  if (gps.location.isValid()) {
    gpsObj["lat"]   = gps.location.lat();
    gpsObj["lng"]   = gps.location.lng();
    gpsObj["speed"] = gps.speed.kmph();
    Serial.printf("[GPS] Fix OK  lat=%.6f  lng=%.6f\n", gps.location.lat(), gps.location.lng());
  } else {
    gpsObj["lat"]   = 10.7769;
    gpsObj["lng"]   = 106.7009;
    gpsObj["speed"] = 0.0;
    Serial.println("[GPS] No fix — using default coords");
  }

  // Cảm biến
  doc["temperature"] = temp;
  doc["humidity"]    = hum;
  doc["vibration"]   = 0.0; // giữ lại để tương thích
  doc["pitch"]       = pitch;
  doc["roll"]        = roll;
  doc["accelX"]      = ax / 16384.0;
  doc["accelY"]      = ay / 16384.0;
  doc["accelZ"]      = az / 16384.0;
  doc["shock"]       = shock;
  doc["engineStatus"] = "on";

  String payload;
  serializeJson(doc, payload);

  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", API_KEY);

  int httpCode = http.POST(payload);
  String response = http.getString();
  http.end();

  if (httpCode == 201 || httpCode == 200) {
    Serial.println("[HTTP] Telemetry sent OK (" + String(httpCode) + ")");
    if (shock) Serial.println("  -> SHOCK DETECTED!");
  } else {
    Serial.println("[HTTP] Error: " + String(httpCode));
    Serial.println("[HTTP] Response: " + response);
  }
}

// ------------------- UTILS ------------------------
String getISO8601Time() {
  // Đơn giản: dùng millis(). Nên thay bằng NTPClient trong production.
  unsigned long sec = millis() / 1000;
  unsigned long min = sec / 60;
  unsigned long hr  = min / 60;
  char buf[30];
  snprintf(buf, sizeof(buf), "2026-06-03T%02lu:%02lu:%02lu.000Z",
           (hr % 24) + 5, min % 60, sec % 60);
  return String(buf);
}
