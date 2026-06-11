# ĐỀ CƯƠNG ĐỒ ÁN

## Hệ thống IIoT Giám sát Xe Tải Đông Lạnh

*(Cold Chain Monitoring System)*

---

## I. TỔNG QUAN ĐỀ TÀI

### 1.1 Bối cảnh & Vấn đề đặt ra

Chuỗi lạnh (cold chain) trong logistics là yêu cầu bắt buộc khi vận chuyển các mặt hàng nhạy cảm như thực phẩm đông lạnh, hải sản tươi sống, dược phẩm và vắc-xin. Tuy nhiên, các hệ thống giám sát truyền thống hoạt động thụ động — chỉ phát hiện sự cố sau khi hàng đã hỏng, không có khả năng can thiệp kịp thời và thiếu dữ liệu để phục vụ kiểm toán, tranh chấp bảo hiểm.

**Vấn đề cần giải quyết:**

- Không theo dõi được nhiệt độ/độ ẩm liên tục trong suốt hành trình
- Không phát hiện được va đập, nghiêng lật, mở cửa trái phép
- Không có cơ chế cảnh báo sớm trước khi vi phạm xảy ra
- Thiếu báo cáo tổng hợp có giá trị pháp lý khi bàn giao hàng

### 1.2 Mục tiêu đề tài

Xây dựng hệ thống IIoT nhúng thu thập dữ liệu đa cảm biến từ khoang hàng đông lạnh, truyền về server xử lý và hiển thị trực quan trên web dashboard — phục vụ giám sát realtime, cảnh báo bất thường và lập báo cáo bàn giao.

### 1.3 Phạm vi & Giới hạn

- **Phạm vi:** Demo trên mô hình thu nhỏ (hộp + đá lạnh), không triển khai xe thực tế
- **Kết nối mạng:** WiFi local (không dùng 4G/LTE)
- **Giao diện:** Web dashboard duy nhất, không có mobile app
- **Ứng dụng mục tiêu:** Logistics dược phẩm, hải sản, thực phẩm chế biến sẵn

---

## II. KIẾN TRÚC HỆ THỐNG

### 2.1 Sơ đồ tổng thể

```
                    HỘP DEMO
        ┌──────────┐    ┌──────────┐
        │  DHT22   │    │ MPU-6050 │
        │ Nhiệt độ │    │Góc nghiêng│
        │  Độ ẩm   │    │Gia tốc/Shock│
        └────┬─────┘    └────┬─────┘
             │               │
             └──────┬────────┘
                    │
             ┌──────▼──────┐
             │    ESP32    │
             │(Vi điều khiển│
             │  trung tâm) │
             └──┬──────┬───┘
          ┌─────┘      └─────┐
     ┌────▼────┐       ┌─────▼──────┐
     │  NEO-6M │       │ Reed Switch│
     │  GNSS   │       │  Cửa hộp  │
     └─────────┘       └────────────┘
          Đá lạnh bên trong
                    │
          WiFi (HTTP POST / WebSocket)
                    │
             ┌──────▼──────┐
             │   Server    │
             │ (Node.js /  │
             │ Python Flask)│
             │  + Database │
             └──────┬──────┘
                    │
             ┌──────▼──────┐
             │Web Dashboard│
             │(Realtime UI)│
             └─────────────┘
```

### 2.2 Luồng dữ liệu

1. ESP32 đọc cảm biến theo chu kỳ (1–5 giây)
2. Đóng gói payload JSON, POST lên server qua WiFi
3. Server nhận, lưu DB, xử lý logic cảnh báo & tính toán
4. Dashboard kết nối WebSocket, cập nhật realtime không cần reload
5. Khi hành trình kết thúc, server tổng hợp Journey Report

---

## III. PHẦN CỨNG (HARDWARE)

### 3.1 Danh sách linh kiện

| Linh kiện | Model | Vai trò | Giao tiếp |
|---|---|---|---|
| Vi điều khiển | ESP32 | Thu thập & truyền dữ liệu | WiFi |
| Cảm biến nhiệt/ẩm | DHT22 | Nhiệt độ (-40~80°C) + Độ ẩm | 1-Wire |
| IMU/Cảm biến chuyển động | MPU-6050 | Góc nghiêng + phát hiện shock | I2C |
| Module định vị | NEO-6M | GNSS định vị GPS | UART |
| Cảm biến cửa | Reed switch + nam châm | Phát hiện mở/đóng nắp | Digital GPIO |
| Nguồn | Pin Li-ion / USB | Cấp nguồn cho ESP32 | — |

### 3.2 Kết nối phần cứng (Wiring)

**DHT22:**
- VCC → 3.3V
- GND → GND
- DATA → GPIO4 (với điện trở pull-up 10kΩ lên 3.3V)

**MPU-6050:**
- VCC → 3.3V
- GND → GND
- SDA → GPIO21
- SCL → GPIO22
- AD0 → GND (địa chỉ I2C: 0x68)

**NEO-6M:**
- VCC → 3.3V
- GND → GND
- TX → GPIO16 (UART2 RX của ESP32)
- RX → GPIO17 (UART2 TX của ESP32)

**Reed Switch:**
- Một đầu → GPIO5
- Đầu còn lại → GND
- Kích hoạt internal pull-up trên GPIO5

### 3.3 Vị trí gắn cảm biến trên hộp demo

- DHT22: bên trong hộp, tránh tiếp xúc trực tiếp với đá
- MPU-6050: gắn chắc vào thành hộp (không được lỏng)
- Reed switch: gắn lên thành hộp, nam châm gắn vào nắp
- NEO-6M: gắn ngoài hoặc gần cửa sổ (cần tín hiệu GPS)
- ESP32: gắn ngoài hoặc trong hộc riêng có khoét lỗ tản nhiệt

---

## IV. PHẦN MỀM NHÚNG (FIRMWARE — ESP32)

### 4.1 Môi trường phát triển

- **Platform:** Arduino IDE hoặc PlatformIO
- **Ngôn ngữ:** C/C++
- **Thư viện chính:**
  - `DHT.h` — đọc DHT22
  - `MPU6050.h` / `Wire.h` — đọc MPU-6050 qua I2C
  - `TinyGPS++.h` — parse dữ liệu NMEA từ NEO-6M
  - `WiFi.h` + `HTTPClient.h` — kết nối WiFi và POST HTTP
  - `ArduinoJson.h` — đóng gói JSON payload

### 4.2 Vòng lặp chính (Main Loop)

```
Khởi động (setup)
 - Kết nối WiFi
 - Init I2C, UART, GPIO
 - Calibrate MPU-6050 (offset)
        │
        ▼ (loop mỗi N giây)
Đọc tất cả cảm biến
 - DHT22: nhiệt độ, độ ẩm
 - MPU-6050: góc pitch/roll, accel
 - NEO-6M: lat, lon, speed
 - Reed switch: OPEN / CLOSED
        │
        ▼
Xử lý sơ bộ trên ESP32
 - Phát hiện shock cục bộ
   (spike gia tốc vượt ngưỡng)
 - Phát hiện cửa vừa chuyển trạng
   thái (edge detection)
        │
        ▼
Đóng gói JSON & POST lên server
{
  "temp": 4.2,
  "humidity": 78.5,
  "pitch": 2.1, "roll": 0.8,
  "accel_x/y/z": [...],
  "shock": false,
  "door": "CLOSED",
  "lat": 10.762, "lon": 106.660,
  "timestamp": "2025-..."
}
```

### 4.3 Xử lý Shock Detection trên firmware

Không dùng SW-420 (quá đơn giản, không phân biệt được loại rung). Dùng chính accelerometer của MPU-6050:

```
Mỗi 50ms: đọc raw accel (ax, ay, az)
→ Tính magnitude: G = √(ax² + ay² + az²)
→ Nếu G > SHOCK_THRESHOLD (mặc định 2.5g) trong < 200ms
  → Đánh dấu shock_event = true
  → Ghi severity level (medium/high/critical)
→ Gửi lên server cùng payload kế tiếp
```

---

## V. PHẦN MỀM SERVER (BACKEND)

### 5.1 Công nghệ đề xuất

- **Runtime:** Node.js (Express) hoặc Python (FastAPI/Flask)
- **Database:** SQLite (demo đơn giản) hoặc PostgreSQL
- **Realtime:** WebSocket (Socket.io hoặc native WS)
- **Deploy:** Chạy local trên máy tính trong cùng mạng WiFi

### 5.2 API Endpoints

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/data` | ESP32 gửi dữ liệu cảm biến |
| GET | `/api/data/latest` | Dashboard lấy dữ liệu mới nhất |
| GET | `/api/data/history` | Lịch sử dữ liệu theo thời gian |
| GET | `/api/alerts` | Danh sách cảnh báo |
| GET | `/api/events/shock` | Danh sách shock events |
| GET | `/api/events/door` | Lịch sử mở/đóng cửa |
| POST | `/api/journey/start` | Bắt đầu hành trình mới |
| POST | `/api/journey/end` | Kết thúc hành trình, trigger report |
| GET | `/api/journey/report/:id` | Lấy Journey Report |
| GET | `/api/settings` | Lấy cấu hình ngưỡng |
| PUT | `/api/settings` | Cập nhật cấu hình ngưỡng |

### 5.3 Schema Database

**Bảng `sensor_data`**

```sql
id, journey_id, timestamp,
temperature, humidity,
pitch, roll,
accel_x, accel_y, accel_z,
shock (boolean), shock_severity,
door_status (OPEN/CLOSED),
lat, lon, speed
```

**Bảng `alerts`**

```sql
id, journey_id, timestamp,
alert_type (TEMP/SHOCK/TILT/DOOR),
severity (LOW/MEDIUM/HIGH/CRITICAL),
value, threshold,
lat, lon,
message
```

**Bảng `journeys`**

```sql
id, start_time, end_time,
status (ACTIVE/COMPLETED),
cargo_type, notes
```

**Bảng `settings`**

```sql
temp_min, temp_max,
humidity_min, humidity_max,
tilt_threshold,
shock_threshold_g,
predictive_window_minutes
```

### 5.4 Logic xử lý Server

#### 5.4.1 Alerting Engine

Mỗi khi nhận payload từ ESP32, server chạy các check:

```
1. NHIỆT ĐỘ:
   a. Nếu temp < temp_min hoặc temp > temp_max → ALERT ngay
   b. Predictive: lấy N điểm gần nhất, tính slope (°C/phút)
      → Nếu slope dương và dự báo vượt max trong X phút → PREDICTIVE ALERT

2. RUNG CHẤN:
   → Nếu shock == true → ghi shock event kèm severity

3. NGHIÊNG/LẬT:
   → Nếu |pitch| > tilt_threshold hoặc |roll| > tilt_threshold → ALERT

4. CỬA:
   → Nếu door_status vừa chuyển từ CLOSED → OPEN → ALERT + ghi timestamp
```

#### 5.4.2 Temperature Excursion Log

```
Mỗi payload nhận: kiểm tra nếu temp ngoài [min, max]
→ Cộng dồn duration_out_of_range += (timestamp_now - timestamp_last)
→ Lưu kèm journey_id
```

#### 5.4.3 Journey Report Generator

Khi nhận POST `/api/journey/end`:

```
→ Query toàn bộ sensor_data của journey_id
→ Tính: temp_min, temp_max, temp_avg
→ Tính: humidity_avg
→ Tính: total_excursion_time (tổng thời gian ngoài ngưỡng)
→ Đếm: shock_events (theo severity)
→ Đếm: door_open_count, door_open_timestamps
→ Extract: GPS coordinates → lộ trình GeoJSON
→ Đóng gói báo cáo JSON, cho phép xuất PDF/CSV
```

---

## VI. WEB DASHBOARD (FRONTEND)

### 6.1 Công nghệ

- **Framework:** React.js hoặc Vue.js (hoặc vanilla HTML/JS nếu đơn giản hơn)
- **Charts:** Chart.js / Recharts
- **Map:** Leaflet.js (OpenStreetMap, miễn phí)
- **Realtime:** Socket.io client / fetch polling

### 6.2 Bố cục Dashboard

#### Trang chính — Live Monitoring

```
┌─────────────────────────────────────────────────────────┐
│ HEADER: Tên hệ thống | Trạng thái kết nối | Giờ        │
├──────────────────┬──────────────────────────────────────┤
│ STATUS CARDS     │  BẢN ĐỒ GPS REALTIME                │
│ 🌡 Nhiệt độ     │  (Leaflet map + marker xe)           │
│ 💧 Độ ẩm        │                                      │
│ 📐 Góc NC       │                                      │
│ 🚪 Cửa          │                                      │
│ ⚡ Shock        │                                      │
├──────────────────┴──────────────────────────────────────┤
│ BIỂU ĐỒ NHIỆT ĐỘ THEO THỜI GIAN (line chart)           │
│ + vùng màu đỏ đánh dấu excursion                       │
│ + đường kẻ ngang: ngưỡng min/max                       │
├─────────────────────────────────────────────────────────┤
│ TIMELINE SỰ KIỆN (alerts log realtime)                  │
│ [10:23] 🔴 Nhiệt độ vượt ngưỡng: 9.2°C                │
│ [10:18] 🟡 Cửa mở (45 giây)                            │
│ [10:11] 🟠 Shock event – Medium                        │
└─────────────────────────────────────────────────────────┘
```

#### Trang Cảnh báo — Alerts

- Danh sách toàn bộ alerts theo thời gian
- Filter theo loại: nhiệt độ / shock / nghiêng / cửa
- Mỗi alert có: thời điểm, loại, giá trị, vị trí GPS, severity badge

#### Trang Cấu hình — Settings

- Form nhập ngưỡng nhiệt độ min/max
- Ngưỡng góc nghiêng (độ)
- Ngưỡng shock (g)
- Cửa sổ dự báo predictive (phút)
- Nút lưu → PUT `/api/settings`

#### Trang Báo cáo — Journey Report

- Nút "Kết thúc hành trình" → trigger tổng hợp
- Hiển thị card tóm tắt: các chỉ số tổng hợp
- Bản đồ lộ trình đầy đủ với markers sự kiện
- Bảng chi tiết shock events
- Timeline mở/đóng cửa
- Nút xuất PDF/CSV

---

## VII. TÍNH NĂNG CHI TIẾT

### 7.1 Theo dõi liên tục (Nhóm 1)

| Chỉ số | Cảm biến | Hiển thị |
|---|---|---|
| Nhiệt độ khoang | DHT22 | Card + line chart theo thời gian |
| Độ ẩm khoang | DHT22 | Card + line chart theo thời gian |
| Vị trí xe | NEO-6M | Marker trên Leaflet map |
| Tốc độ | NEO-6M | Card hiển thị km/h |

### 7.2 Hệ thống Cảnh báo (Nhóm 2)

**Cảnh báo Nhiệt độ (2 cấp):**
- *Predictive:* phân tích trend 5 phút gần nhất → ước tính thời gian đến ngưỡng → hiển thị countdown
- *Exceedance:* vượt ngưỡng ngay lập tức → alert đỏ + ghi excursion log

**Cảnh báo Rung chấn/Shock:**
- Phân biệt rung đường bình thường vs va đập mạnh (peak spike detection)
- 3 cấp độ: Medium (2–4g) / High (4–6g) / Critical (>6g)
- Ghi timestamp + GPS + severity

**Cảnh báo Nghiêng/Lật:**
- Phát hiện khi góc pitch hoặc roll vượt ngưỡng cài đặt
- Hữu ích khi bốc/dỡ hàng sai tư thế hoặc xe bị lật

**Cảnh báo Mở cửa:**
- Reed switch phát hiện mỗi lần nắp khoang mở
- Ghi timestamp mở + thời gian cửa mở (duration)
- Hiển thị timeline song song với biểu đồ nhiệt độ

### 7.3 Báo cáo Bàn giao (Nhóm 3)

Nội dung báo cáo Journey Report:

| Hạng mục | Nội dung |
|---|---|
| Nhiệt độ | Min / Max / Trung bình / Tổng thời gian excursion |
| Độ ẩm | Trung bình |
| Shock | Số sự kiện theo từng cấp độ (medium/high/critical) |
| Cửa | Tổng số lần mở, thời điểm, thời gian mỗi lần |
| Lộ trình | Bản đồ đầy đủ + điểm đánh dấu sự kiện |
| Xuất file | PDF / CSV phục vụ kiểm toán, bảo hiểm |

### 7.4 Cấu hình Ngưỡng (Nhóm 4)

Toàn bộ ngưỡng được cài đặt qua dashboard, không hardcode:

| Tham số | Mặc định Demo | Dược phẩm | Đông lạnh |
|---|---|---|---|
| Nhiệt độ min | 0°C | 2°C | -20°C |
| Nhiệt độ max | 8°C | 8°C | -15°C |
| Góc nghiêng tối đa | 45° | 30° | 45° |
| Ngưỡng shock | 2.5g | 1.5g | 3g |
| Cửa sổ predictive | 10 phút | 10 phút | 10 phút |

---

## VIII. KẾ HOẠCH DEMO

### 8.1 Chuẩn bị phần cứng demo

- Hộp carton hoặc thùng xốp nhỏ
- Đá lạnh (hoặc đá khô nếu có) bên trong
- Gắn tất cả cảm biến theo sơ đồ wiring
- Kết nối ESP32 vào cùng mạng WiFi với server

### 8.2 Kịch bản trình bày (5 bước)

| Bước | Thao tác | Kết quả mong đợi |
|---|---|---|
| 1 | Đặt hộp bình thường, đóng nắp | Dashboard ổn định, nhiệt độ thấp, không alert |
| 2 | Nghiêng hộp > 45° | Alert nghiêng/lật xuất hiện ngay |
| 3 | Đập mạnh một cái vào thành hộp | Shock event được ghi nhận + hiển thị |
| 4 | Mở nắp hộp | Alert mở cửa + nhiệt độ bắt đầu tăng dần |
| 5 | Di chuyển hộp quanh phòng | GPS marker cập nhật trên bản đồ |
| 6 | Nhấn "Kết thúc hành trình" | Journey Report tổng hợp đầy đủ |

---

## IX. PHÂN CÔNG & TIẾN ĐỘ

### 9.1 Phân chia công việc (gợi ý nếu nhóm)

| Giai đoạn | Công việc | Người phụ trách |
|---|---|---|
| Phần cứng | Mua linh kiện, wiring, test từng cảm biến | — |
| Firmware | Code ESP32, test truyền JSON | — |
| Backend | Server API, DB, alerting engine | — |
| Frontend | Dashboard UI, biểu đồ, map | — |
| Tích hợp | Kết nối end-to-end, test toàn hệ thống | — |
| Demo | Dựng kịch bản, chuẩn bị thuyết trình | — |

### 9.2 Tiến độ đề xuất

| Tuần | Milestone |
|---|---|
| 1–2 | Mua linh kiện, wiring, test cảm biến riêng lẻ |
| 3–4 | Firmware ESP32 hoàn chỉnh, test gửi dữ liệu |
| 5–6 | Backend server + database + API hoạt động |
| 7–8 | Dashboard cơ bản (live data, biểu đồ) |
| 9–10 | Alerting engine + Journey Report |
| 11 | Tích hợp end-to-end, debug |
| 12 | Demo, báo cáo, thuyết trình |

---

## X. KẾT QUẢ DỰ KIẾN & ĐÁNH GIÁ

### 10.1 Deliverables

- Mô hình phần cứng demo hoạt động được
- Firmware ESP32 đầy đủ chức năng
- Server backend với đầy đủ API
- Web dashboard realtime
- Tài liệu kỹ thuật + báo cáo đồ án

### 10.2 Tiêu chí đánh giá

- Dữ liệu cảm biến hiển thị realtime chính xác
- Hệ thống cảnh báo phân biệt đúng các tình huống
- Predictive alert hoạt động có độ trễ < 1 phút
- Journey Report đầy đủ và xuất được file
- Dashboard responsive, dễ đọc khi trình bày

### 10.3 Hướng mở rộng (nếu có thời gian)

- Thêm xác thực người dùng (login cho dispatcher / khách hàng)
- Thêm cảnh báo qua email/SMS (Twilio, SendGrid)
- Hỗ trợ multi-vehicle (nhiều thiết bị cùng lúc)
- Thêm kết nối 4G (SIM7600) để demo điều kiện thực tế
- Machine learning phát hiện pattern bất thường

---

*Đề cương phiên bản 1.0 — cập nhật theo tiến độ thực tế của đồ án*
