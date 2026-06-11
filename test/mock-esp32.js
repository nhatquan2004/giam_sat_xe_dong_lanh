/**
 * Mock ESP32 — Gửi dữ liệu đầy đủ cảm biến (GPS + DHT11 + MPU6500) lên Backend
 * Chạy: node mock-esp32.js
 */

const http = require('http');

const CONFIG = {
  host: 'localhost',
  port: 3001,
  path: '/api/telemetry/ingest',
  apiKey: 'hardware-api-key-here',
  vehicleId: '6a1fbe2d0275cae4b3c8af78',
  intervalMs: 3000,
};

const waypoints = [
  { lat: 10.7769, lng: 106.7009 },
  { lat: 10.7755, lng: 106.7025 },
  { lat: 10.7735, lng: 106.7040 },
  { lat: 10.7715, lng: 106.7055 },
  { lat: 10.7695, lng: 106.7070 },
  { lat: 10.7675, lng: 106.7085 },
  { lat: 10.7655, lng: 106.7100 },
  { lat: 10.7635, lng: 106.7115 },
  { lat: 10.7615, lng: 106.7130 },
  { lat: 10.7595, lng: 106.7145 },
];

function getISO8601Time() {
  return new Date().toISOString();
}

function sendTelemetry(wp, speed) {
  const temp = -2.5 + Math.random() * 2;
  const humidity = 60 + Math.random() * 20;
  const pitch = (Math.random() - 0.5) * 5;
  const roll = (Math.random() - 0.5) * 5;
  const ax = 0.05 + Math.random() * 0.1;
  const ay = 0.02 + Math.random() * 0.1;
  const az = 0.95 + Math.random() * 0.1;
  const shock = Math.random() > 0.95; // 5% chance

  const payload = JSON.stringify({
    vehicleId: CONFIG.vehicleId,
    timestamp: getISO8601Time(),
    gps: { lat: wp.lat, lng: wp.lng, speed },
    temperature: temp,
    humidity: humidity,
    vibration: 0,
    pitch: pitch,
    roll: roll,
    accelX: ax,
    accelY: ay,
    accelZ: az,
    shock: shock,
    engineStatus: 'on',
  });

  const options = {
    hostname: CONFIG.host,
    port: CONFIG.port,
    path: CONFIG.path,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CONFIG.apiKey,
      'Content-Length': Buffer.byteLength(payload),
    },
  };

  const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => (data += chunk));
    res.on('end', () => {
      if (res.statusCode === 200 || res.statusCode === 201) {
        let extra = '';
        if (shock) extra += ' [SHOCK]';
        console.log(`[OK ${res.statusCode}] lat=${wp.lat.toFixed(5)} lng=${wp.lng.toFixed(5)} temp=${temp.toFixed(1)}°C${extra}`);
      } else {
        console.log(`[ERR ${res.statusCode}] ${data}`);
      }
    });
  });

  req.on('error', (e) => console.error(`[NET ERR] ${e.message}`));
  req.write(payload);
  req.end();
}

let idx = 0;
function loop() {
  const wp = waypoints[idx % waypoints.length];
  const speed = 15 + Math.random() * 20;
  sendTelemetry(wp, speed);
  idx++;
}

console.log('[MockESP32] Full sensor mock (DHT11 + MPU6500) starting...');
console.log(`[MockESP32] Target: http://${CONFIG.host}:${CONFIG.port}${CONFIG.path}`);
console.log('');
loop();
setInterval(loop, CONFIG.intervalMs);
