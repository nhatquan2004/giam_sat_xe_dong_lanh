# PlatformIO Setup (Tuy chon - Khuyen dung)

Neu ban dung VS Code, PlatformIO la cach quan ly thu vien va board tot hon Arduino IDE.

## Cai dat

1. Cai **VS Code**: https://code.visualstudio.com/
2. Mo VS Code → Extensions (Ctrl+Shift+X) → tim `PlatformIO IDE` → Install
3. Khoi dong lai VS Code

## Mo project

1. File > Open Folder → chon `d:\IIoT\platformio`
2. PlatformIO se tu dong cai `platform-espressif32` va thu vien `TinyGPSPlus`
3. Chon file `src/main.cpp` de code
4. Nhan nut **→ Upload** de nap code

## Sao chep code tu Arduino

Vi PlatformIO dung C++ thuan (khong co `setup()`/`loop()` magic), ban can doi ten file `.ino` thanh `main.cpp` va them include Arduino.h o dau.

Tuy nhien, de don gian, ban co the dung Arduino IDE cho 2 file `NEO6M_Basic.ino` va `NEO6M_WebMap.ino` da tao san.
