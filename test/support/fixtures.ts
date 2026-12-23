import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { Event } from '../../src/modules/events/event.entity';
import { EventSeat } from '../../src/modules/events/event-seat.entity';
import { User } from '../../src/modules/users/user.entity';

export function createUser(db: DataSource) {
  return db.manager.save(
    db.manager.create(User, {
      email: `${randomUUID()}@example.com`,
      passwordHash: '!',
    }),
  );
}

/** Mỗi test tạo sự kiện riêng nên các test không ảnh hưởng nhau. */
export async function createEventWithSeats(
  db: DataSource,
  prices: number[],
  status: Event['status'] = 'PUBLISHED',
) {
  const event = await db.manager.save(
    db.manager.create(Event, {
      name: 'Sự kiện test',
      venue: 'Hà Nội',
      startsAt: new Date(Date.now() + 86_400_000),
      status,
    }),
  );
  const seats = await db.manager.save(
    prices.map((price, i) =>
      db.manager.create(EventSeat, {
        eventId: event.id,
        seatCode: `A${i + 1}`,
        price,
      }),
    ),
  );
  return { event, seats };
}
