import { DataSource } from 'typeorm';
import { Event } from '../modules/events/event.entity';
import { EventSeat } from '../modules/events/event-seat.entity';
import { User } from '../modules/users/user.entity';

/** Chỉ thêm dữ liệu demo khi chưa có sự kiện nào. */
export async function seed(dataSource: DataSource) {
  await dataSource.transaction(async (manager) => {
    if ((await manager.count(Event)) > 0) return;

    // Hash giả: tài khoản này chưa đăng nhập được cho tới khi có auth.
    await manager.upsert(
      User,
      { email: 'demo@example.com', passwordHash: '!' },
      ['email'],
    );
    const event = await manager.save(
      manager.create(Event, {
        name: 'Đêm nhạc demo',
        venue: 'Nhà hát Thành phố',
        startsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        status: 'PUBLISHED',
      }),
    );
    const seats = ['A', 'B', 'C', 'D', 'E'].flatMap((row) =>
      Array.from({ length: 20 }, (_, i) => ({
        eventId: event.id,
        seatCode: `${row}${i + 1}`,
        price: row === 'A' ? 1_000_000 : 500_000,
      })),
    );
    await manager.insert(EventSeat, seats);
    console.log(`> Đã tạo sự kiện demo với ${seats.length} ghế`);
  });
}
