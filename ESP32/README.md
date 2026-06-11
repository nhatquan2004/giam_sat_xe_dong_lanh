# Huong Dan NEO-6M + ESP32

## So do noi chan

```text
NEO-6M Module          ESP32
+-----------+          +-----------+
| VCC       |--------> | 3.3V      |
| GND       |--------> | GND       |
| TX        |--------> | GPIO 17   | (RX2 / UART2 RX)
| RX        |--------> | GPIO 16   | (TX2 / UART2 TX)
| PPS       |---NC--> | (khong noi)|
+-----------+          +-----------+
```

**Luu y quan trong:**
- **TX cua NEO-6M** noi voi **GPIO 17** cua ESP32 (UART2 RX)
- **RX cua NEO-6M** noi voi **GPIO 16** cua ESP32 (UART2 TX)
- VCC chi dung **3.3V** (module nay khong chiu 5V)
- PPS (Pulse Per Second) khong can noi neu chi lay toa do

## Module NEO-6M output nhu the nao?

NEO-6M xuat du lieu dang **chuoi van ban NMEA 0183** qua UART (9600 baud mac dinh), vi du:

```
$GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47
$GPRMC,123519,A,4807.038,N,01131.000,E,022.4,084.4,230394,003.1,W*6A
```

Cac cau lenh NMEA chinh:
- **$GPGGA**: Toa do, do cao, so ve tinh, chat luong tin hieu
- **$GPRMC**: Thoi gian, ngay, toa do, toc do
- **$GPGSA**: Ve tinh dang duoc su dung
- **$GPGSV**: Danh sach ve tinh nhin thay

Thu vien **TinyGPSPlus** se tu dong "parse" cac chuoi nay cho ban.

## Cai dat thu vien can thiet

1. Mo Arduino IDE
2. Vao **Sketch > Include Library > Manage Libraries...**
3. Tim va cai dat: **TinyGPSPlus** by Mikal Hart

## Cach chay

### 1. Basic (`NEO6M_Basic`)
- Nap code vao ESP32
- Mo **Serial Monitor** (baud 115200)
- Doi 30-60 giay de module bat ve tinh (lan dau co the lau hon, nen de ngoai troi hoac gan cua so)
- Khi co toa do, ban se thay link Google Maps, click vao la xem duoc vi tri

### 2. WebMap (`NEO6M_WebMap`)
- Nap code vao ESP32
- ESP32 se phat WiFi: `ESP32_GPS_Map` / mat khau `12345678`
- Hoac sua `useAPMode = false` va dien WiFi nha ban de ESP32 ket noi mang nha
- Dien thoai/may tinh ket noi cung WiFi do
- Mo trinh duyet vao IP hien tren Serial Monitor (thuong la `192.168.4.1` neu dung AP mode)
- Xem ban do cap nhat real-time, co duong di chuyen (path) va thong so GPS

## Xem tren Map Global

### Cach 1: Dung Google Maps (voi Basic)
Khi co toa do, copy link tu Serial Monitor dang:
```
https://www.google.com/maps?q=10.123456,106.123456
```
Paste vao trinh duyet.

### Cach 2: Dung WebMap (khuyen dung)
Trang web tu dong hien thi vi tri tren ban do OpenStreetMap (mien phi, khong can API key), co the xem tren bat ky thiet bi nao trong cung mang WiFi.

## Loi thuong gap

- **Khong co tin hieu**: De module ngoai troi hoac gan cua so thoang. GPS khong xuyen tuong. Lan dau bat co the mat 1-2 phut (cold start).
- **In ra ky tu rac**: Kiem tra lai baud rate (mac dinh NEO-6M la 9600) va day noi TX->RX, RX->TX da dung chua.
- **WebMap khong mo duoc**: Kiem tra dien thoai/may tinh da ket noi dung WiFi cua ESP32 chua.
