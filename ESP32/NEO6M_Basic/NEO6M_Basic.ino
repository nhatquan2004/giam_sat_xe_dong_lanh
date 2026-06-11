#include <TinyGPSPlus.h>
#include <HardwareSerial.h>

// Khai báo GPS sử dụng UART2 của ESP32
TinyGPSPlus gps;
HardwareSerial gpsSerial(2);  // UART2

// Chân nối với NEO-6M
#define GPS_RX 16   // ESP32 RX2 <- NEO-6M TX
#define GPS_TX 17   // ESP32 TX2 -> NEO-6M RX
#define GPS_BAUD 9600

void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("=== Khoi dong NEO-6M GPS (Basic) ===");

  gpsSerial.begin(GPS_BAUD, SERIAL_8N1, GPS_RX, GPS_TX);
  Serial.println("Dang doi tin hieu GPS...");
  Serial.println("(Lan dau co the mat 30-60 giay de bat duoc ve tinh, nen de ngoai troi hoac gan cua so)");
  Serial.println();
}

void loop() {
  // Đọc dữ liệu từ GPS
  while (gpsSerial.available() > 0) {
    gps.encode(gpsSerial.read());
  }

  // In thông tin mỗi 2 giây
  static unsigned long lastPrint = 0;
  if (millis() - lastPrint > 2000) {
    lastPrint = millis();
    printGPSInfo();
  }
}

void printGPSInfo() {
  if (gps.location.isValid()) {
    double lat = gps.location.lat();
    double lng = gps.location.lng();

    Serial.println("===== VI TRI GPS =====");
    Serial.print("Vi do (Latitude) : ");
    Serial.print(lat, 6);
    Serial.println(" (Do phia Bac la +, phia Nam la -)");

    Serial.print("Kinh do (Longitude): ");
    Serial.print(lng, 6);
    Serial.println(" (Do phia Dong la +, phia Tay la -)");

    // Link Google Maps
    Serial.print("Link Google Maps: https://www.google.com/maps?q=");
    Serial.print(lat, 6);
    Serial.print(",");
    Serial.println(lng, 6);

    if (gps.altitude.isValid()) {
      Serial.print("Do cao (Altitude)  : ");
      Serial.print(gps.altitude.meters());
      Serial.println(" m");
    }
    if (gps.speed.isValid()) {
      Serial.print("Toc do (Speed)     : ");
      Serial.print(gps.speed.kmph());
      Serial.println(" km/h");
    }
    if (gps.satellites.isValid()) {
      Serial.print("So ve tinh (Sats)  : ");
      Serial.println(gps.satellites.value());
    }
    if (gps.date.isValid() && gps.time.isValid()) {
      Serial.print("Thoi gian UTC      : ");
      Serial.print(gps.date.day()); Serial.print("/");
      Serial.print(gps.date.month()); Serial.print("/");
      Serial.print(gps.date.year()); Serial.print(" ");
      Serial.print(gps.time.hour()); Serial.print(":");
      Serial.print(gps.time.minute()); Serial.print(":");
      Serial.println(gps.time.second());
    }
    Serial.println();
  } else {
    Serial.println("Chua co tin hieu GPS... Dang doi ve tinh.");
    Serial.print("Da nhan duoc ");
    Serial.print(gps.charsProcessed());
    Serial.println(" ky tu tu module.");
    Serial.println();
  }
}
