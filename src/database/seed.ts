import dataSource from './data-source';
import { Event } from '../modules/events/event.entity';
import { EventSeat } from '../modules/events/event-seat.entity';
import { User } from '../modules/users/user.entity';

const EVENT_NAME = 'Đêm nhạc demo';

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Không chạy seed trên production');
  }
  await dataSource.initialize();
  try {
    await dataSource.transaction(async (manager) => {
      if (await manager.existsBy(Event, { name: EVENT_NAME })) {
        console.log('Đã có dữ liệu demo, bỏ qua.');
        return;
      }
      // Hash giả: tài khoản này chưa đăng nhập được cho tới khi có auth.
      await manager.upsert(
        User,
        { email: 'demo@example.com', passwordHash: '!' },
        ['email'],
      );
      const event = await manager.save(
        manager.create(Event, {
          name: EVENT_NAME,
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
      console.log(`Đã tạo sự kiện ${event.id} với ${seats.length} ghế.`);
    });
  } finally {
    await dataSource.destroy();
  }
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
