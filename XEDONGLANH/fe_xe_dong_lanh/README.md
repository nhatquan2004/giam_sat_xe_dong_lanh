# Xe Dong Lanh Frontend

Ứng dụng Next.js App Router cho trung tâm giám sát đội xe đông lạnh.

## Chạy dự án

```bash
cp .env.example .env.local
npm install
npm run dev
```

Mặc định frontend gọi backend tại `http://localhost:3001/api` và kết nối
Socket.IO namespace `/monitoring` tại `http://localhost:3001`.

## Vai trò

- `ADMIN`: tổng quan đội xe, bản đồ, quản lý xe, cảnh báo và người dùng.
- `DRIVER`: nhiệt độ trực tuyến, cảnh báo và nhật ký của xe được phân công.

Map dùng Leaflet với tile OpenStreetMap nên chạy local không cần API key bản đồ.
