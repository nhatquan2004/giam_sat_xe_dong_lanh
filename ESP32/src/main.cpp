#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <TinyGPSPlus.h>
#include <HardwareSerial.h>
#include <ArduinoJson.h>
#include <time.h>
#include <DHT.h>
#include <Wire.h>

// ============= CONFIG =============
const char* WIFI_SSID   = "RUBY'S COFFEE 2";
const char* WIFI_PASS   = "33337777";
const char* SERVER_IP   = "192.168.102.49";
const int   SERVER_PORT = 3001;
const char* VEHICLE_CODE  = "XE-101";
const char* API_KEY     = "hardware-api-key-here";
#define SEND_INTERVAL 5000
#define MPU_SAMPLE_INTERVAL_MS 50
#define DHT_SAMPLE_INTERVAL_MS 5000
#define GPS_LOG_INTERVAL_MS 3000
#define GPS_EXPECTED_SAT_MIN 4
// ==================================

// GPS
TinyGPSPlus gps;
HardwareSerial gpsSerial(2);
#define GPS_RX 16
#define GPS_TX 17
#define GPS_BAUD 9600

// DHT11
#define DHT_PIN  4
#define DHT_TYPE DHT11
DHT dht(DHT_PIN, DHT_TYPE);

// MPU-6500
#define MPU_SDA 21
#define MPU_SCL 22
#define MPU_ADDR 0x68
#define MPU_REG_WHO_AM_I 0x75
#define MPU_REG_PWR_MGMT_1 0x6B
#define MPU_REG_CONFIG 0x1A
#define MPU_REG_GYRO_CONFIG 0x1B
#define MPU_REG_ACCEL_CONFIG 0x1C
#define MPU_REG_ACCEL_CONFIG2 0x1D

unsigned long lastSend = 0;
unsigned long lastDhtSample = 0;
unsigned long lastGpsLogMs = 0;
unsigned long lastRawNmeaLogMs = 0;
unsigned long lastMovingDetected = 0;
bool engineOnState = true;
float cachedTemp = 0.0f;
float cachedHum = 0.0f;
uint32_t lastSatView = 0;
uint32_t bytesSeen = 0;
uint32_t sentencesSeen = 0;
char nmeaLine[160];
size_t nmeaLineLen = 0;
bool gpsDebugRawEnabled = true;
constexpr float ACCELERATION_THRESHOLD_G = 1.05f;
constexpr unsigned long STOP_CONFIRM_MS = 60000;
constexpr float MPU_STILL_BIAS_G = 1.0f;
constexpr float MPU_NOISE_DEADBAND_G = 0.03f;
constexpr float MPU_ACCEL_SCALE_2G = 16384.0f;
constexpr float MPU_GYRO_SCALE_250DPS = 131.0f;
constexpr float MPU_TILT_WARN_DEG = 25.0f;
constexpr float MPU_TILT_CRITICAL_DEG = 60.0f;
constexpr float MPU_SHOCK_THRESHOLD_G = 1.5f;
constexpr float MPU_ROLLOVER_THRESHOLD_DEG = 70.0f;
constexpr float MPU_BASELINE_SMOOTHING = 0.98f;

String getISOTimestamp() {
  struct tm timeinfo;
  if (!getLocalTime(&timeinfo)) return "1970-01-01T00:00:00.000Z";
  char buf[30];
  strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%S.000Z", &timeinfo);
  return String(buf);
}

bool writeMpuRegister(uint8_t reg, uint8_t value) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(reg);
  Wire.write(value);
  return Wire.endTransmission(true) == 0;
}

bool readMpuRegister(uint8_t reg, uint8_t& value) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(reg);
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom((uint8_t)MPU_ADDR, (uint8_t)1, true) != 1) return false;
  value = Wire.read();
  return true;
}

bool initMPU6500() {
  uint8_t whoAmI = 0;
  if (!readMpuRegister(MPU_REG_WHO_AM_I, whoAmI)) {
    return false;
  }

  if (whoAmI != 0x70) {
    // keep running; some boards may report different IDs
  }

  if (!writeMpuRegister(MPU_REG_PWR_MGMT_1, 0x80)) return false;
  delay(100);
  if (!writeMpuRegister(MPU_REG_PWR_MGMT_1, 0x01)) return false;
  delay(10);
  if (!writeMpuRegister(MPU_REG_CONFIG, 0x03)) return false;        // low-pass filter
  if (!writeMpuRegister(MPU_REG_GYRO_CONFIG, 0x00)) return false;   // +/- 250 dps
  if (!writeMpuRegister(MPU_REG_ACCEL_CONFIG, 0x00)) return false;  // +/- 2g
  if (!writeMpuRegister(MPU_REG_ACCEL_CONFIG2, 0x03)) return false; // accel DLPF
  return true;
}

bool readMPU(int16_t& ax, int16_t& ay, int16_t& az, int16_t& gx, int16_t& gy, int16_t& gz) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B);
  if (Wire.endTransmission(false) != 0) {
    ax = ay = az = gx = gy = gz = 0;
    return false;
  }
  if (Wire.requestFrom((uint8_t)MPU_ADDR, (uint8_t)14, true) != 14) {
    ax = ay = az = gx = gy = gz = 0;
    return false;
  }
  ax = (Wire.read() << 8) | Wire.read();
  ay = (Wire.read() << 8) | Wire.read();
  az = (Wire.read() << 8) | Wire.read();
  Wire.read(); Wire.read();
  gx = (Wire.read() << 8) | Wire.read();
  gy = (Wire.read() << 8) | Wire.read();
  gz = (Wire.read() << 8) | Wire.read();
  return true;
}

float rawToG(int16_t raw) {
  return raw / MPU_ACCEL_SCALE_2G;
}

float rawGyroToDps(int16_t raw) {
  return raw / MPU_GYRO_SCALE_250DPS;
}

float vectorMagnitudeG(float xg, float yg, float zg) {
  return sqrtf(xg * xg + yg * yg + zg * zg);
}

float clampAbsDeadband(float value, float deadband) {
  return (fabsf(value) < deadband) ? 0.0f : value;
}

float calcTiltDeg(float xg, float yg, float zg) {
  float mag = vectorMagnitudeG(xg, yg, zg);
  if (mag < 0.001f) return 0.0f;
  float normalizedZ = constrain(zg / mag, -1.0f, 1.0f);
  return acosf(normalizedZ) * 57.2957795f;
}

struct MpuTelemetry {
  float peakAccelG = 0.0f;
  float peakDeltaG = 0.0f;
  float rollDeg = 0.0f;
  float pitchDeg = 0.0f;
  bool shock = false;
  bool rollover = false;
};

void printSensorLog(
  float temp,
  double lat, double lng, double speed, int sats
) {
  // Serial.println("\n========== SENSOR LOG ==========");
  // Serial.printf("[DHT11]  Temp: %.1f C\n", temp);
  // Serial.printf("[GPS]    Lat=%.5f Lng=%.5f Speed=%.1f km/h Sats=%d\n", lat, lng, speed, sats);
  // Serial.println("================================");
}

void pollGps() {
  while (gpsSerial.available() > 0) {
    const char c = static_cast<char>(gpsSerial.read());
    bytesSeen++;

    if (c == '$') {
      nmeaLineLen = 0;
      nmeaLine[nmeaLineLen++] = c;
    } else if (nmeaLineLen > 0) {
      if (c == '\n') {
        nmeaLine[nmeaLineLen] = '\0';
        sentencesSeen++;
        gps.encode(c);
        if (gpsDebugRawEnabled && millis() - lastRawNmeaLogMs >= 1000) {
          lastRawNmeaLogMs = millis();
          // Serial.printf("[NMEA] raw=%s | bytes=%lu sentences=%lu\n", nmeaLine, bytesSeen, sentencesSeen);
        }
        if (nmeaLineLen >= 4 && nmeaLine[1] == 'G' && nmeaLine[2] == 'S' && nmeaLine[3] == 'V') {
          lastSatView = max<uint32_t>(lastSatView, gps.satellites.isValid() ? gps.satellites.value() : 0);
        }
        nmeaLineLen = 0;
      } else if (c != '\r' && nmeaLineLen < sizeof(nmeaLine) - 1) {
        nmeaLine[nmeaLineLen++] = c;
      }
    }

    gps.encode(c);
  }
}

void logGpsCompact() {
  if (millis() - lastGpsLogMs < GPS_LOG_INTERVAL_MS) return;
  lastGpsLogMs = millis();

  const bool locValid = gps.location.isValid();
  const bool fixNow = locValid && gps.location.age() < 2500;
  const int satUsed = gps.satellites.isValid() ? gps.satellites.value() : 0;
  const int satView = lastSatView > 0 ? lastSatView : satUsed;
  const double lat = locValid ? gps.location.lat() : 0.0;
  const double lng = locValid ? gps.location.lng() : 0.0;
  const double speed = gps.speed.isValid() ? gps.speed.kmph() : 0.0;
  const float hdop = gps.hdop.isValid() ? gps.hdop.hdop() : 99.9f;
  const char* quality = !fixNow ? "SEARCH" : (hdop <= 2.0f ? "GOOD" : (hdop <= 5.0f ? "WEAK" : "POOR"));

  char satBar[13];
  const int satClamped = satUsed > 12 ? 12 : satUsed;
  for (int i = 0; i < 12; i++) satBar[i] = (i < satClamped) ? '#' : '-';
  satBar[12] = '\0';

  // Serial.printf("[GPS] %s | view=%02d used=%02d/12 [%s] | fix=%s | lat=%.6f lng=%.6f | speed=%.2f km/h | hdop=%.1f | age=%s ms\n",
  //               quality,
  //               satView,
  //               satUsed,
  //               satBar,
  //               fixNow ? "LOCKED" : "SEARCHING",
  //               lat,
  //               lng,
  //               speed,
  //               hdop,
  //               locValid ? String(gps.location.age()).c_str() : "n/a");
}

void sendTelemetry(
  double lat, double lng, double speed,
  float temp,
  const MpuTelemetry& mpu,
  bool engineOn
) {
  if (WiFi.status() != WL_CONNECTED) {
    // Serial.println("[HTTP] SKIPPED - WiFi not connected");
    return;
  }

  HTTPClient http;
  String url = "http://" + String(SERVER_IP) + ":" + String(SERVER_PORT) + "/api/telemetry/ingest";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-api-key", API_KEY);
  http.setTimeout(5000);

  JsonDocument doc;
  doc["vehicleCode"] = VEHICLE_CODE;
  doc["timestamp"] = getISOTimestamp();
  doc["temperature"] = temp;
  doc["vibrationPeak"] = mpu.peakAccelG;
  doc["vibrationDelta"] = mpu.peakDeltaG;
  doc["rollDeg"] = mpu.rollDeg;
  doc["pitchDeg"] = mpu.pitchDeg;
  doc["shockDetected"] = mpu.shock;
  doc["rolloverDetected"] = mpu.rollover;
  doc["engineStatus"] = engineOn ? "on" : "off";
  doc["gps"]["lat"] = lat;
  doc["gps"]["lng"] = lng;
  doc["gps"]["speed"] = speed;

  String payload;
  serializeJson(doc, payload);

  int code = http.POST(payload);
  (void)code;
  http.end();
}

void sampleDhtIfNeeded(unsigned long now) {
  if (now - lastDhtSample < DHT_SAMPLE_INTERVAL_MS) return;
  lastDhtSample = now;

  float temp = dht.readTemperature();
  float hum = dht.readHumidity();
  if (!isnan(temp)) cachedTemp = temp;
  if (!isnan(hum)) cachedHum = hum;
}

void setup() {
  Serial.begin(115200);
  delay(500);
  // Serial.println("\n=== ESP32 Cold Chain Tracker ===");

  gpsSerial.begin(GPS_BAUD, SERIAL_8N1, GPS_RX, GPS_TX);
  // Serial.println("[GPS] NEO-6M init OK");
  // Serial.printf("[GPS] stable tracking threshold: >= %d satellites\n", GPS_EXPECTED_SAT_MIN);

  dht.begin();
  // Serial.println("[DHT] DHT11 init OK (GPIO4)");

  Wire.begin(MPU_SDA, MPU_SCL);
  if (!initMPU6500()) {
    // Serial.println("[MPU] init FAILED");
  }

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  // Serial.print("[WiFi] Connecting");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    // Serial.print(".");
  }
  // Serial.println();
  // Serial.print("[WiFi] Connected! ESP32 IP: ");
  // Serial.println(WiFi.localIP());
  // Serial.printf("[WiFi] Target server: %s:%d\n\n", SERVER_IP, SERVER_PORT);

  configTime(7 * 3600, 0, "pool.ntp.org", "time.nist.gov");
  // Serial.print("[NTP] Syncing");
  struct tm timeinfo;
  for (int i = 0; i < 10 && !getLocalTime(&timeinfo); i++) {
    // Serial.print(".");
    delay(1000);
  }
  // Serial.println();
  // Serial.println(&timeinfo, "[NTP] Time: %Y-%m-%d %H:%M:%S");
  // Serial.println("Ready!\n");
}

void loop() {
  pollGps();
  logGpsCompact();

  if (gps.satellites.isValid()) {
    lastSatView = max<uint32_t>(lastSatView, gps.satellites.value());
  }

  unsigned long now = millis();
  sampleDhtIfNeeded(now);

  static MpuTelemetry mpuWindow;
  static float prevMag = 0.0f;
  static bool prevValid = false;
  static unsigned long lastMpuSample = 0;

  if (now - lastMpuSample >= MPU_SAMPLE_INTERVAL_MS) {
    lastMpuSample = now;

    int16_t axRaw = 0, ayRaw = 0, azRaw = 0, gxRaw = 0, gyRaw = 0, gzRaw = 0;
    bool mpuOk = readMPU(axRaw, ayRaw, azRaw, gxRaw, gyRaw, gzRaw);
    float axg = rawToG(axRaw);
    float ayg = rawToG(ayRaw);
    float azg = rawToG(azRaw);
    float gxDps = rawGyroToDps(gxRaw);
    float gyDps = rawGyroToDps(gyRaw);
    float gzDps = rawGyroToDps(gzRaw);
    float mag = vectorMagnitudeG(axg, ayg, azg);
    float delta = prevValid ? fabsf(mag - prevMag) : 0.0f;
    float tiltDeg = calcTiltDeg(axg, ayg, azg);
    float rollDeg = atan2f(ayg, azg) * 57.2957795f;
    float pitchDeg = atan2f(-axg, sqrtf(ayg * ayg + azg * azg)) * 57.2957795f;

    mpuWindow.peakAccelG = max(mpuWindow.peakAccelG, mag);
    mpuWindow.peakDeltaG = max(mpuWindow.peakDeltaG, delta);
    mpuWindow.rollDeg = max(mpuWindow.rollDeg, fabsf(rollDeg));
    mpuWindow.pitchDeg = max(mpuWindow.pitchDeg, fabsf(pitchDeg));
    mpuWindow.shock = mpuWindow.shock || (mag >= MPU_SHOCK_THRESHOLD_G || delta >= 0.35f || fabsf(gxDps) >= 120.0f || fabsf(gyDps) >= 120.0f || fabsf(gzDps) >= 120.0f);
    mpuWindow.rollover = mpuWindow.rollover || (fabsf(rollDeg) >= MPU_ROLLOVER_THRESHOLD_DEG || fabsf(pitchDeg) >= MPU_ROLLOVER_THRESHOLD_DEG || tiltDeg >= MPU_ROLLOVER_THRESHOLD_DEG);

    (void)mpuOk;
    prevMag = mag;
    prevValid = true;
  }

  if (now - lastSend >= SEND_INTERVAL) {
    lastSend = now;

    int sats = gps.satellites.isValid() ? gps.satellites.value() : 0;
    double lat = gps.location.isValid() ? gps.location.lat() : 10.7769;
    double lng = gps.location.isValid() ? gps.location.lng() : 106.7009;
    double speed = gps.speed.isValid() ? gps.speed.kmph() : 0.0;

    MpuTelemetry mpuToSend = mpuWindow;
    mpuToSend.peakDeltaG = clampAbsDeadband(mpuToSend.peakDeltaG, MPU_NOISE_DEADBAND_G);
    if (mpuToSend.peakAccelG < MPU_NOISE_DEADBAND_G) mpuToSend.peakAccelG = 0.0f;

    printSensorLog(cachedTemp, lat, lng, speed, sats);
    sendTelemetry(lat, lng, speed, cachedTemp, mpuToSend, engineOnState);

    mpuWindow = MpuTelemetry{};
  }
}
