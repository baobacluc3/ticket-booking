# Ticket Booking API

API đặt vé sự kiện có chọn ghế. NestJS 11, PostgreSQL, TypeORM, Redis.

## Chạy

Chạy toàn bộ bằng Docker:

```bash
docker compose up --build
```

Hoặc chạy app trên máy khi đang phát triển (cần Node 22 và Docker):

```bash
npm install
cp .env.example .env
npm run db:up
npm run migration:run
npm run seed
npm run start:dev
```

- Swagger: http://localhost:3000/docs
- Health: http://localhost:3000/health

Hai cách dùng chung cổng 3000, nên dừng container `api` (`docker compose stop api`) trước khi chạy `start:dev`.

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm test` | Unit test |
| `npm run test:e2e` | E2E với Postgres và Redis thật (Testcontainers, cần Docker) |
| `npm run exercise:hold` | Kiểm tra bài tập giữ ghế |
| `npm run lint:check` | Lint, không tự sửa |
| `npm run migration:generate -- src/database/migrations/Ten` | Tạo migration từ thay đổi của entity |

Sau khi tạo migration, thêm class của nó vào `src/database/migrations/index.ts`.

## Cấu trúc

```
src/
  config/      kiểm tra biến môi trường
  database/    data source, migration, seed
  redis/       kết nối Redis dùng chung
  health/      GET /health
  modules/     users, events, bookings
test/
  support/     Testcontainers, dữ liệu mẫu
  exercises/   test của các bài tập
docs/exercises/
```

## Chưa có

Auth, thanh toán, hàng đợi (BullMQ), cache. `BookingsService.holdSeats` đang là bài tập, chưa được viết.
