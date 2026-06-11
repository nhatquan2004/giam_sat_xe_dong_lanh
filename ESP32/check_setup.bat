@echo off
chcp 65001 >nul
echo =========================================
echo    KIEM TRA SETUP ESP32 TREN WINDOWS
echo =========================================
echo.

echo [1] CAC CONG COM DANG CO TREN MAY:
echo --------------------------------------------------
wmic path Win32_SerialPort get DeviceID,Description,Name 2>nul
if %errorlevel% neq 0 (
    echo Khong the liet ke COM port bang WMIC.
    echo Thu dung PowerShell...
    powershell -Command "Get-PnpDevice -Class Ports | Where-Object {$_.Status -eq 'OK'} | Select-Object Name, InstanceId | Format-Table -AutoSize"
)
echo.

echo [2] KIEM TRA DRIVER USB PHO BIEN:
echo --------------------------------------------------
echo --- CP210x (Silicon Labs) ---
powershell -Command "Get-PnpDevice -FriendlyName '*CP210*' | Select-Object Name, Status | Format-Table -AutoSize" 2>nul
if %errorlevel% neq 0 echo Khong tim thay CP210x.
echo.
echo --- CH340/CH341 (WCH) ---
powershell -Command "Get-PnpDevice -FriendlyName '*CH34*' | Select-Object Name, Status | Format-Table -AutoSize" 2>nul
if %errorlevel% neq 0 echo Khong tim thay CH340.
echo.

echo [3] THONG TIN HE THONG:
echo --------------------------------------------------
echo May tinh: %COMPUTERNAME%
echo Nguoi dung: %USERNAME%
echo.

echo [4] HUONG DAN:
echo --------------------------------------------------
echo - Neu khong thay COM port nao, ESP32 chua duoc nhan dien.
echo   Hay kiem tra:
echo    1. Cap USB co ket noi chac chan khong?
echo    2. Da cai driver USB-UART chua? (xem SETUP.md)
echo    3. Thu doi cap USB khac (neu co the)
echo.
echo - Neu thay COM port nhung khong nap code duoc:
echo   Hay gi nut BOOT tren ESP32 trong luc nhan Upload.
echo.

echo =========================================
echo     Nhan phim bat ky de thoat...
echo =========================================
pause >nul
