# Setup Day Du - San sang nap code

## 1. Cai Arduino IDE (neu chua co)

- Tai ve tai: https://www.arduino.cc/en/software
- Cai dat ban Arduino IDE 2.x (khuyen dung) hoac 1.8.x

## 2. Them Board ESP32 vao Arduino IDE

### Arduino IDE 2.x:
1. Vao **File > Preferences**
2. O "Additional boards manager URLs" them:
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
3. Vao **Boards Manager** (Ctrl+Shift+B) → tim "ESP32" → cai **"ESP32 by Espressif Systems"**
4. Doi cai dat xong (~5-10 phut tuy mang)

### Arduino IDE 1.8.x:
1. **File > Preferences**
2. O "Additional Boards Manager URLs" paste link tren roi nhan OK
3. **Tools > Board > Boards Manager...** → tim "ESP32" → cai dat

## 3. Cai Driver USB-UART cho ESP32

ESP32 thuong dung 1 trong 2 chip USB:

| Chip | Cach nhan biet | Link tai driver |
|------|---------------|-----------------|
| **CP2102** | tren mach ghi "CP2102" | https://www.silabs.com/developers/usb-to-uart-bridge-vcp-drivers |
| **CH340/CH9102** | tren mach ghi "CH340" | https://www.wch-ic.com/downloads/CH341SER_ZIP.html |

**Cach nhanh:** Cam ESP32 vao may → mo **Device Manager** → xem duoi "Ports (COM & LPT)" co hien `Silicon Labs CP210x` hay `USB-SERIAL CH340` khong. Neu co dau `!` vang → chua co driver.

## 4. Cai Thu Vien TinyGPSPlus

1. Mo Arduino IDE
2. **Sketch > Include Library > Manage Libraries...**
3. Go tim: `TinyGPSPlus`
4. Chon **TinyGPSPlus by Mikal Hart** → nhan **Install**

## 5. Chon Board & Port

1. Cam ESP32 vao may qua cap USB
2. Tren Arduino IDE:
   - **Tools > Board > ESP32 Arduino > DOIT ESP32 DEVKIT V1** (hoac board tuong ung cua ban)
   - **Tools > Port** → chon COM port cua ESP32 (vi du: COM3)

## 6. Nap code

### Cach A: Dung Arduino IDE truc tiep
1. Mo file `.ino` (vi du `NEO6M_Basic.ino` hoac `NEO6M_WebMap.ino`)
2. Nhan **Upload** (mui ten →) hoac Ctrl+U
3. Neu bao "Failed to connect to ESP32": **gi nut BOOT tren ESP32 trong khi nhan Upload, roi nha tay**

### Cach B: Dung PlatformIO (VS Code) - Khuyen dung cho du an lon
Xem `platformio/README.md` trong folder nay.

## 7. Kiem tra sau khi nap

1. Mo **Serial Monitor** (Ctrl+Shift+M hoac bieu tuong kinh lup)
2. Set baud rate: **115200**
3. Reset ESP32 (nhan nut RST)
4. Neu thay dong "Khoi dong NEO-6M GPS" → thanh cong!

---

## Loi thuong gap khi nap

| Loi | Cach sua |
|-----|----------|
| `Failed to connect to ESP32` | Gi nut BOOT khi Upload, hoac chuyen Bootloader mode |
| `A fatal error occurred: Failed to connect` | Kiem tra day USB, thu doi cap USB khac |
| `COM port not found` | Cai driver USB, kiem tra Device Manager |
| `Board not found` | Chon dung board "ESP32 Dev Module" |
