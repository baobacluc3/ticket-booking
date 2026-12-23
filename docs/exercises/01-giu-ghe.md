# Bài tập 1: giữ ghế

Viết `holdSeats` trong `src/modules/bookings/bookings.service.ts`, rồi chạy:

```bash
npm run exercise:hold
```

Lúc đầu cả 6 test đều đỏ. Xong khi cả 6 đều xanh **và** bạn trả lời được các câu hỏi ở cuối.

## Yêu cầu

- Nhận `userId`, `eventId`, `seatIds`. Trả về booking `PENDING`, hết hạn sau `HOLD_MINUTES` phút.
- Ghế giữ được khi đang `AVAILABLE`, hoặc `HELD` nhưng đã quá `holdExpiresAt`.
- Thiếu ghế, ghế của sự kiện khác, hoặc ghế đang bị giữ: ném `ConflictException`, không thay đổi gì trong database.
- `booking_items.price` lưu giá lúc đặt. `total` là tổng các giá đó.

## Cách làm gợi ý

1. **Viết bản không khóa trước.** Đọc ghế, kiểm tra, tạo booking, cập nhật ghế. Chạy test: 1 đến 4 có thể xanh, test 5 sẽ đỏ. Xem có bao nhiêu người cùng "đặt được" một ghế.
2. **Vẽ ra giấy** hai request chạy xen kẽ để thấy vì sao sai.
3. **Thêm transaction** bằng `this.dataSource.transaction(async (manager) => { ... })`. Chạy lại. Test 5 vẫn đỏ: transaction một mình không đủ.
4. **Thêm khóa** để request thứ hai phải đợi, tức `SELECT ... FOR UPDATE`.

Bên trong transaction, mọi truy vấn phải đi qua `manager`. Dùng nhầm repository thường thì truy vấn đó chạy ngoài transaction.

<details>
<summary>Gợi ý khi bí: khóa trong TypeORM</summary>

`manager.find(EventSeat, { where, order, lock: { mode: 'pessimistic_write' } })` và `In(seatIds)` từ `typeorm`.

</details>

## Về deadlock

Test 6 bắt được lỗi khi bạn khóa từng ghế một theo thứ tự người dùng gửi lên. Nhưng nó **không** chắc bắt được việc quên `ORDER BY id` khi khóa tất cả ghế bằng một câu `SELECT`: Postgres thường tình cờ đọc các dòng theo cùng thứ tự, nên test vẫn xanh. Vẫn cần `ORDER BY` vì Postgres không hứa thứ tự đó.

## Câu hỏi tự kiểm tra

1. Vì sao transaction ở mức `READ COMMITTED` không chặn được đặt trùng nếu thiếu khóa?
2. Request thứ hai đợi khóa xong thì đọc thấy dữ liệu cũ hay mới?
3. Bỏ `ORDER BY id` thì tình huống nào gây deadlock?
4. Có thể làm bằng một câu `UPDATE ... WHERE status = 'AVAILABLE'` rồi đếm số dòng không? Được gì, mất gì?
5. Khi ghế quá hạn được người khác lấy, booking cũ vẫn `PENDING`. Ai nên chuyển nó sang `EXPIRED`, và lúc nào?
6. Vì sao không giữ khóa database trong suốt 10 phút chờ thanh toán?

Viết câu trả lời vào `docs/adr/0001-giu-ghe.md`. Đó là tài liệu ôn phỏng vấn của bạn.
