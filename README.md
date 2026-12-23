# Ticket Booking API

API đặt vé sự kiện có chọn ghế. NestJS 11, PostgreSQL, TypeORM, Redis.

## Chạy

Chỉ cần [Node.js 22](https://nodejs.org). Không cần Docker, không cần cài PostgreSQL.

```bash
npm run dev
```

Lệnh này tự cài package, tạo `.env`, bật PostgreSQL đi kèm, chạy migration, thêm dữ liệu demo rồi chạy app.

- Swagger: http://localhost:3000/docs
- Health: http://localhost:3000/health

PostgreSQL chạy nền ở cổng 5433, dữ liệu nằm trong `.data/`. Nếu cổng đó đã có Postgres (ví dụ từ Docker Compose) thì app dùng luôn cái đó.

## Lệnh thường dùng

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chuẩn bị mọi thứ và chạy app |
| `npm run db:stop` | Tắt PostgreSQL đi kèm |
| `npm run exercise:hold` | Kiểm tra bài tập giữ ghế |
| `npm test` | Unit test |
| `npm run test:e2e` | E2E, tự bật PostgreSQL |
| `npm run test:e2e:docker` | E2E với Postgres và Redis bằng Testcontainers (CI dùng lệnh này) |
| `npm run lint:check` | Lint, không tự sửa |
| `npm run migration:generate -- src/database/migrations/Ten` | Tạo migration từ thay đổi của entity |
| `docker compose up --build` | Chạy bản production bằng Docker |

E2E và bài tập dùng database `ticket_booking_test` và xóa sạch nó mỗi lần chạy.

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
