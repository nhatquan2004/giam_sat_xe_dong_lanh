/**
 * Kiểm tra MongoDB trực tiếp — xem ESP32 đã gửi data lên BE chưa
 * Dùng mongodb driver từ BE project (không cần cài thêm)
 * Chạy: node check-db.js
 */

const { MongoClient } = require('D:/IIoT/be_xe_dong_lanh/node_modules/mongodb');

const MONGODB_URI =
  'mongodb+srv://nguyenman2642004_db_user:man260404@xedonglanh.9spuayc.mongodb.net/?appName=Xedonglanh';

async function main() {
  const client = new MongoClient(MONGODB_URI);
  try {
    await client.connect();
    console.log('Connected to MongoDB Atlas.\n');

    const db = client.db('test');
    const telemetry = db.collection('telemetries');
    const vehicles = db.collection('vehicles');

    // Đếm tổng telemetry
    const total = await telemetry.countDocuments();
    console.log(`Tổng số telemetry trong DB: ${total}\n`);

    // Lấy 5 bản ghi mới nhất
    const docs = await telemetry
      .find({})
      .sort({ timestamp: -1 })
      .limit(5)
      .toArray();

    if (docs.length === 0) {
      console.log('(Chưa có telemetry nào — ESP32 chưa gửi lên)');
    } else {
      console.log('=== 5 TELEMETRY MỚI NHẤT ===\n');
      docs.forEach((doc, i) => {
        const time = new Date(doc.timestamp).toLocaleTimeString('vi-VN');
        console.log(`--- #${i + 1} | ${time} ---`);
        console.log(`  Nhiệt độ : ${doc.temperature ?? '--'} °C`);
        console.log(`  Độ ẩm    : ${doc.humidity ?? '--'} %`);
        console.log(`  Pitch    : ${doc.pitch?.toFixed(2) ?? '--'} °`);
        console.log(`  Roll     : ${doc.roll?.toFixed(2) ?? '--'} °`);
        console.log(`  Accel    : X=${doc.accelX?.toFixed(3) ?? '--'} Y=${doc.accelY?.toFixed(3) ?? '--'} Z=${doc.accelZ?.toFixed(3) ?? '--'}`);
        console.log(`  Shock    : ${doc.shock ? 'YES' : 'NO'}`);
        console.log(`  GPS      : lat=${doc.lat?.toFixed(5) ?? '--'}, lng=${doc.lng?.toFixed(5) ?? '--'}`);
        console.log(`  Speed    : ${doc.speed ?? '--'} km/h`);
        console.log();
      });
    }

    // Trạng thái xe
    const v = await vehicles.findOne({ vehicleCode: 'XTC-11' });
    if (v) {
      console.log('=== TRẠNG THÁI XE XTC-11 ===');
      console.log(`  Status   : ${v.status}`);
      console.log(`  Temp     : ${v.currentTemp ?? '--'} °C`);
      console.log(`  Humidity : ${v.currentHumidity ?? '--'} %`);
      console.log(`  Pitch    : ${v.currentPitch?.toFixed(2) ?? '--'} °`);
      console.log(`  Roll     : ${v.currentRoll?.toFixed(2) ?? '--'} °`);
      console.log(`  GPS      : lat=${v.currentLat?.toFixed(5) ?? '--'}, lng=${v.currentLng?.toFixed(5) ?? '--'}`);
      console.log(`  LastSeen : ${v.lastSeen ? new Date(v.lastSeen).toLocaleString('vi-VN') : '--'}`);
    }
  } catch (err) {
    console.error('Lỗi:', err.message);
  } finally {
    await client.close();
  }
}

main();
