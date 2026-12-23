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

### Máy không có Docker

Cần Node 22 và PostgreSQL 13 trở lên (cài từ https://www.postgresql.org/download/). Không cần Redis.

```bash
npm install
cp .env.no-docker.example .env
# Mở .env, thay YOUR_PASSWORD bằng mật khẩu Postgres của máy
npm run db:create
npm run migration:run
npm run seed
npm run start:dev
```

Test và bài tập dùng database `ticket_booking_test` và **xóa sạch nó mỗi lần chạy**.

Hiện chưa tính năng nào cần Redis. Khi làm tới BullMQ và cache, máy này sẽ cần một Redis, ví dụ Memurai trên Windows hoặc Redis cloud, rồi thêm `REDIS_URL` vào `.env`.

### Địa chỉ

- Swagger: http://localhost:3000/docs
- Health: http://localhost:3000/health

Hai cách dùng chung cổng 3000, nên dừng container `api` (`docker compose stop api`) trước khi chạy `start:dev`.

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm test` | Unit test |
| `npm run test:e2e` | E2E với Postgres thật: Docker, hoặc Postgres trên máy nếu có `TEST_DATABASE_URL` |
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
