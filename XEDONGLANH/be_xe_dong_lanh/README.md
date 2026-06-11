# Xe Dong Lanh Backend

NestJS API for realtime cold-chain fleet monitoring.

## Start

```bash
cp .env.example .env
npm install
npm run start:dev
```

Swagger is available at `http://localhost:3001/api/docs`.

## Realtime

Connect a Socket.IO client to namespace `/monitoring` with an access JWT:

```ts
io('http://localhost:3001/monitoring', { auth: { token: accessToken } });
```

Admins receive all events. Drivers receive events only for their assigned vehicle.

## Bootstrap Admin

Public registration creates driver accounts only. Create the initial admin in MongoDB
with a bcrypt-hashed password, or promote a trusted seeded account before using
admin-only user and vehicle endpoints.
