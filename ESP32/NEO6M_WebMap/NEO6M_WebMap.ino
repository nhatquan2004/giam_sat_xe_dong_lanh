#include <WiFi.h>
#include <WebServer.h>
#include <TinyGPSPlus.h>
#include <HardwareSerial.h>

// ============= CẤU HÌNH WIFI =============
// Đổi thông tin này thành WiFi nhà bạn, hoặc để nguyên để ESP32 phát WiFi riêng
const char* ssid = "ESP32_GPS_Map";   // Tên WiFi (nếu dùng AP mode)
const char* password = "12345678";      // Mật khẩu WiFi (tối thiểu 8 ký tự)
bool useAPMode = true;                  // true = Phát WiFi, false = Kết nối WiFi nhà

// Nếu useAPMode = false, điền WiFi nhà bạn:
const char* homeSSID = "RUBY'S COFFEE 2";
const char* homePASS = "3333777";
// ============= END CẤU HÌNH =============

TinyGPSPlus gps;
HardwareSerial gpsSerial(2);

#define GPS_RX 16
#define GPS_TX 17
#define GPS_BAUD 9600

WebServer server(80);

unsigned long lastGpsRead = 0;
double currentLat = 0.0;
double currentLng = 0.0;
int currentSats = 0;
bool gpsValid = false;

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("=== Khoi dong NEO-6M GPS + WebMap ===");

  gpsSerial.begin(GPS_BAUD, SERIAL_8N1, GPS_RX, GPS_TX);

  // Kết nối WiFi
  if (useAPMode) {
    WiFi.softAP(ssid, password);
    Serial.print("WiFi AP Mode - Ten: ");
    Serial.println(ssid);
    Serial.print("IP: ");
    Serial.println(WiFi.softAPIP());
  } else {
    WiFi.begin(homeSSID, homePASS);
    Serial.print("Dang ket noi WiFi");
    while (WiFi.status() != WL_CONNECTED) {
      delay(500);
      Serial.print(".");
    }
    Serial.println();
    Serial.print("Da ket noi! IP: ");
    Serial.println(WiFi.localIP());
  }

  server.on("/", handleRoot);
  server.on("/api/gps", handleGPSAPI);
  server.begin();
  Serial.println("Web server da san sang!");
}

void loop() {
  // Đọc GPS
  while (gpsSerial.available() > 0) {
    gps.encode(gpsSerial.read());
  }

  // Cập nhật tọa độ mỗi 1 giây
  if (millis() - lastGpsRead > 1000) {
    lastGpsRead = millis();
    if (gps.location.isValid()) {
      currentLat = gps.location.lat();
      currentLng = gps.location.lng();
      currentSats = gps.satellites.isValid() ? gps.satellites.value() : 0;
      gpsValid = true;
    } else {
      gpsValid = false;
    }
  }

  server.handleClient();
}

// API trả về JSON tọa độ
void handleGPSAPI() {
  String json = "{";
  json += "\"valid\":" + String(gpsValid ? "true" : "false") + ",";
  json += "\"lat\":" + String(currentLat, 6) + ",";
  json += "\"lng\":" + String(currentLng, 6) + ",";
  json += "\"sats\":" + String(currentSats) + ",";
  json += "\"alt\":" + String(gps.altitude.isValid() ? gps.altitude.meters() : 0.0, 1) + ",";
  json += "\"speed\":" + String(gps.speed.isValid() ? gps.speed.kmph() : 0.0, 1);
  json += "}";
  server.send(200, "application/json", json);
}

// Trang web hiển thị bản đồ
void handleRoot() {
  String page = R"rawliteral(
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ESP32 GPS Tracker</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', sans-serif; background: #f0f2f5; }
    #map { height: 80vh; width: 100%; }
    .info-panel {
      background: white;
      padding: 15px;
      display: flex;
      justify-content: space-around;
      flex-wrap: wrap;
      box-shadow: 0 -2px 10px rgba(0,0,0,0.1);
    }
    .info-item { text-align: center; margin: 5px; }
    .info-item h3 { font-size: 0.8rem; color: #666; margin-bottom: 4px; }
    .info-item p { font-size: 1.1rem; font-weight: bold; color: #333; }
    .status-dot {
      display: inline-block; width: 10px; height: 10px;
      border-radius: 50%; margin-right: 6px;
    }
    .status-ok { background: #28a745; }
    .status-wait { background: #ffc107; }
    .title-bar {
      background: #1a73e8; color: white; padding: 12px;
      text-align: center; font-size: 1.1rem; font-weight: bold;
    }
  </style>
</head>
<body>
  <div class="title-bar">
    <span id="statusDot" class="status-dot status-wait"></span>
    ESP32 GPS Tracker - <span id="statusText">Dang doi tin hieu...</span>
  </div>
  <div id="map"></div>
  <div class="info-panel">
    <div class="info-item">
      <h3>Vi do (Lat)</h3>
      <p id="latText">--</p>
    </div>
    <div class="info-item">
      <h3>Kinh do (Lng)</h3>
      <p id="lngText">--</p>
    </div>
    <div class="info-item">
      <h3>So ve tinh</h3>
      <p id="satsText">--</p>
    </div>
    <div class="info-item">
      <h3>Do cao (m)</h3>
      <p id="altText">--</p>
    </div>
    <div class="info-item">
      <h3>Toc do (km/h)</h3>
      <p id="speedText">--</p>
    </div>
  </div>

  <script>
    // Khoi tao ban do Leaflet (mien phi, khong can API key)
    const map = L.map('map').setView([10.762622, 106.660172], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    let marker = null;
    let pathLine = L.polyline([], { color: '#1a73e8', weight: 3 }).addTo(map);
    const pathCoords = [];

    async function updateGPS() {
      try {
        const res = await fetch('/api/gps');
        const data = await res.json();

        document.getElementById('latText').textContent = data.valid ? data.lat.toFixed(6) : '--';
        document.getElementById('lngText').textContent = data.valid ? data.lng.toFixed(6) : '--';
        document.getElementById('satsText').textContent = data.sats || '--';
        document.getElementById('altText').textContent = data.alt ? data.alt.toFixed(1) : '--';
        document.getElementById('speedText').textContent = data.speed ? data.speed.toFixed(1) : '--';

        const dot = document.getElementById('statusDot');
        const txt = document.getElementById('statusText');

        if (data.valid) {
          dot.className = 'status-dot status-ok';
          txt.textContent = 'Da dinh vi GPS';

          const pos = [data.lat, data.lng];
          if (!marker) {
            marker = L.marker(pos).addTo(map);
            map.setView(pos, 16);
          } else {
            marker.setLatLng(pos);
          }
          pathCoords.push(pos);
          pathLine.setLatLngs(pathCoords);
        } else {
          dot.className = 'status-dot status-wait';
          txt.textContent = 'Chua co tin hieu GPS';
        }
      } catch (e) {
        console.error('Loi cap nhat GPS:', e);
      }
    }

    updateGPS();
    setInterval(updateGPS, 2000);
  </script>
</body>
</html>
)rawliteral";
  server.send(200, "text/html", page);
}
