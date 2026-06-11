# Hướng dẫn Tích hợp ESP32 — IIoT Xe Dong Lanh

## 1. Tổng quan

Hệ thống đã được chuẩn bị sẵn sàng để ESP32 gửi dữ liệu GPS (và các cảm biến khác) lên Backend qua HTTP POST. Frontend sẽ tự động cập nhật vị trí realtime qua WebSocket.

**Luồng dữ liệu:**
```
ESP32 (NEO-6M GPS) --HTTP POST--> Backend --WebSocket--> Frontend (Leaflet Map)
```

## 2. Thay đổi trên Backend

Để ESP32 có thể gửi **chỉ GPS** (không bắt buộc phải có nhiệt độ/rung chấn), mình đã sửa:

| File | Thay đổi |
|---|---|
| `src/telemetry/dto/ingest-telemetry.dto.ts` | `temperature`, `vibration`, `engineStatus` → `IsOptional()` |
| `src/telemetry/schemas/telemetry.schema.ts` | Các field trên → không bắt buộc trong MongoDB |
| `src/telemetry/telemetry.service.ts` | Gán default nếu thiếu (`temp = dto.temperature ?? vehicle.currentTemp ?? 0`) |

Backend đã build thành công. Chỉ cần chạy `node dist/main` (hoặc `npm run start:prod`).

## 3. Danh sách linh kiện

| Linh kiện | Model | Giao tiếp | Chân ESP32 |
|---|---|---|---|
| Vi điều khiển | ESP32 DevKit | — | — |
| GPS | NEO-6M | UART | RX=GPIO16, TX=GPIO17 |
| Nhiệt độ/ẩm | DHT11 | 1-Wire | GPIO4 |
| Gia tốc/Góc | MPU-6500 | I2C | SDA=GPIO21, SCL=GPIO22 |

> **Bước 1 ưu tiên:** Chỉ cần cắm **ESP32 + NEO-6M GPS** để test vị trí trước. Các cảm biến còn lại thêm sau.

## 4. Wiring

### NEO-6M GPS → ESP32
```
NEO-6M          ESP32
VCC  -------->  3.3V
GND  -------->  GND
TX   -------->  GPIO16 (RX2)
RX   -------->  GPIO17 (TX2)
```

### DHT11 → ESP32
```
DHT11           ESP32
VCC  -------->  3.3V
GND  -------->  GND
DATA -------->  GPIO4
```

### MPU-6500 → ESP32
```
MPU-6500        ESP32
VCC  -------->  3.3V
GND  -------->  GND
SDA  -------->  GPIO21
SCL  -------->  GPIO22
```

> **Lưu ý:** GPS cần đặt gần cửa sổ hoặc ngoài trời để bắt sóng vệ tinh.

## 5. Cấu hình trước khi nạp code

Mở file `ESP32_ColdChain/ESP32_ColdChain.ino` và sửa 3 dòng sau:

```cpp
const char* WIFI_SSID     = "YOUR_WIFI_SSID";      // <<< Tên WiFi của bạn
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";  // <<< Mật khẩu WiFi
const char* SERVER_URL    = "http://192.168.1.100:3001/api/telemetry/ingest"; // <<< IP máy tính chạy BE
const char* API_KEY       = "hardware-api-key-here"; // <<< Lấy từ .env TELEMETRY_API_KEY
const char* VEHICLE_ID    = "6a1fbe2d0275cae4b3c8af78"; // ID xe XTC-11 trong DB
```

**Cách lấy IP máy tính chạy Backend:**
- Windows: mở CMD, gõ `ipconfig`, lấy IPv4 của mạng WiFi (vd: `192.168.1.100`).
- Đảm bảo ESP32 và máy tính chạy Backend **chung mạng WiFi**.

**API Key:**
- Mở file `be_xe_dong_lanh/.env`, copy giá trị `TELEMETRY_API_KEY=`.

## 6. Cài thư viện Arduino IDE / PlatformIO

Cần cài các thư viện sau (Arduino IDE → Sketch → Include Library → Manage Libraries):

- `TinyGPS++` by Mikal Hart
- `ArduinoJson` by Benoit Blanchon
- `DHT sensor library` by Adafruit

> Các thư viện `WiFi.h` và `HTTPClient.h` có sẵn trong core ESP32 (ESP32 Arduino Core).

## 7. Nạp code vào ESP32

1. Chọn Board: **ESP32 Dev Module**
2. Chọn đúng Port COM
3. Upload sketch
4. Mở Serial Monitor (115200 baud) để xem log

Bạn sẽ thấy log như:
```
[ESP32] Cold Chain Monitor Starting...
[GPS] NEO-6M UART2 init OK (RX=16, TX=17)
[WiFi] Connected. IP: 192.168.1.123
[HTTP] Telemetry sent OK (201)
```

## 8. Test không cần phần cứng (Mock ESP32)

Nếu chưa có ESP32, mình đã viết sẵn script giả lập ở `D:\IIoT\test\mock-esp32.js`.

**Cách chạy:**
```bash
cd D:\IIoT\test
node mock-esp32.js
```

Script này sẽ mô phỏng xe XTC-11 di chuyển quanh TP.HCM, gửi GPS mỗi 3 giây. Mở frontend ở `http://localhost:3000` (hoặc 3002), vào trang chi tiết xe XTC-11, bạn sẽ thấy marker trên bản đồ di chuyển realtime.

## 9. Kiểm tra trên Frontend

1. Mở browser: `http://localhost:3000` (hoặc port FE đang chạy)
2. Đăng nhập (admin)
3. Vào menu **Xe tải** → chọn **XTC-11**
4. Xem card **Vị trí hiện tại** — bản đồ Leaflet sẽ hiển thị marker xe, tự động cập nhật khi ESP32 gửi dữ liệu mới.

## 10. Payload gửi lên Server (đầy đủ cảm biến)

```json
{
  "vehicleId": "6a1fbe2d0275cae4b3c8af78",
  "timestamp": "2026-06-03T12:30:00.000Z",
  "gps": {
    "lat": 10.7769,
    "lng": 106.7009,
    "speed": 15.5
  },
  "temperature": -2.5,
  "humidity": 72.0,
  "pitch": 2.1,
  "roll": 0.8,
  "accelX": 0.05,
  "accelY": 0.02,
  "accelZ": 0.98,
  "shock": false,
  "engineStatus": "on"
}
```

Nếu chỉ có GPS, có thể gửi tối thiểu:
```json
{
  "vehicleId": "...",
  "timestamp": "...",
  "gps": { "lat": 10.7769, "lng": 106.7009, "speed": 0 }
}
```

Backend sẽ tự động gán giá trị mặc định cho các field còn thiếu.

## 11. Troubleshooting

| Vấn đề | Nguyên nhân | Cách fix |
|---|---|---|
| `[HTTP] Error: 401` | Sai API Key | Kiểm tra `x-api-key` header vs `.env` |
| `[HTTP] Error: 404` | Sai URL / BE chưa chạy | Kiểm tra `SERVER_URL`, đảm bảo BE chạy ở port 3001 |
| `[GPS] No fix yet` | GPS chưa bắt sóng | Đặt module gần cửa sổ, đợi 1-2 phút |
| `WiFi not connected` | Sai SSID/Password | Kiểm tra lại thông tin WiFi |
| Marker không di chuyển | FE chưa kết nối WebSocket | Refresh trang, kiểm tra network tab |

---

**Tác giả:** Tích hợp bởi Devin AI — Dự án IIoT Xe Dong Lanh.
