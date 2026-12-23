import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { Booking } from '../../src/modules/bookings/booking.entity';
import { BookingItem } from '../../src/modules/bookings/booking-item.entity';
import { BookingsService } from '../../src/modules/bookings/bookings.service';
import { EventSeat } from '../../src/modules/events/event-seat.entity';
import { createEventWithSeats, createUser } from '../support/fixtures';

describe('Bài tập 1: giữ ghế', () => {
  let module: TestingModule;
  let db: DataSource;
  let bookings: BookingsService;
  let userId: string;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    await module.init();
    db = module.get(DataSource);
    bookings = module.get(BookingsService);
    userId = (await createUser(db)).id;
  });

  afterAll(() => module.close());

  it('1. tạo booking PENDING và chuyển ghế sang HELD trong 10 phút', async () => {
    const { event, seats } = await createEventWithSeats(db, [500_000, 700_000]);
    const seatIds = seats.map((s) => s.id);

    const { id } = await bookings.holdSeats({
      userId,
      eventId: event.id,
      seatIds,
    });

    const booking = await db.manager.findOneByOrFail(Booking, { id });
    expect(booking).toMatchObject({
      userId,
      eventId: event.id,
      status: 'PENDING',
      total: 1_200_000,
    });
    const minutesLeft = (booking.expiresAt.getTime() - Date.now()) / 60_000;
    expect(minutesLeft).toBeGreaterThan(9);
    expect(minutesLeft).toBeLessThan(11);

    const held = await db.manager.findBy(EventSeat, { bookingId: id });
    expect(held.map((s) => s.id).sort()).toEqual([...seatIds].sort());
    for (const seat of held) {
      expect(seat.status).toBe('HELD');
      expect(seat.holdExpiresAt).toEqual(booking.expiresAt);
    }

    const items = await db.manager.findBy(BookingItem, { bookingId: id });
    expect(items.map((i) => i.price).sort()).toEqual([500_000, 700_000]);
  });

  it('2. một ghế đã bị giữ thì không giữ ghế nào cả', async () => {
    const { event, seats } = await createEventWithSeats(db, [100, 200]);
    await bookings.holdSeats({
      userId,
      eventId: event.id,
      seatIds: [seats[1].id],
    });

    await expect(
      bookings.holdSeats({
        userId,
        eventId: event.id,
        seatIds: seats.map((s) => s.id),
      }),
    ).rejects.toThrow(ConflictException);

    const free = await db.manager.findOneByOrFail(EventSeat, {
      id: seats[0].id,
    });
    expect(free.status).toBe('AVAILABLE');
    expect(await db.manager.countBy(Booking, { eventId: event.id })).toBe(1);
  });

  it('3. từ chối ghế thuộc sự kiện khác', async () => {
    const { event, seats } = await createEventWithSeats(db, [100]);
    const other = await createEventWithSeats(db, [100]);

    await expect(
      bookings.holdSeats({
        userId,
        eventId: event.id,
        seatIds: [seats[0].id, other.seats[0].id],
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('4. ghế quá hạn giữ thì người khác lấy được', async () => {
    const { event, seats } = await createEventWithSeats(db, [100]);
    const input = { userId, eventId: event.id, seatIds: [seats[0].id] };
    const first = await bookings.holdSeats(input);
    await db.manager.update(EventSeat, seats[0].id, {
      holdExpiresAt: new Date(Date.now() - 1000),
    });

    const second = await bookings.holdSeats(input);

    expect(second.id).not.toBe(first.id);
    const seat = await db.manager.findOneByOrFail(EventSeat, {
      id: seats[0].id,
    });
    expect(seat.bookingId).toBe(second.id);
  });

  it('5. 500 request cùng một ghế, đúng 1 thành công', async () => {
    const { event, seats } = await createEventWithSeats(db, [100]);

    const results = await Promise.allSettled(
      Array.from({ length: 500 }, () =>
        bookings.holdSeats({
          userId,
          eventId: event.id,
          seatIds: [seats[0].id],
        }),
      ),
    );

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expectOnlyConflicts(results);
    expect(await db.manager.countBy(Booking, { eventId: event.id })).toBe(1);
  });

  it('6. hai người chọn cùng ghế theo thứ tự ngược nhau, không deadlock', async () => {
    for (let round = 0; round < 30; round++) {
      const { event, seats } = await createEventWithSeats(db, [1, 2, 3, 4]);
      const seatIds = seats.map((s) => s.id);
      const results = await Promise.allSettled(
        Array.from({ length: 10 }, (_, i) =>
          bookings.holdSeats({
            userId,
            eventId: event.id,
            seatIds: i % 2 ? seatIds : [...seatIds].reverse(),
          }),
        ),
      );
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      expectOnlyConflicts(results);
    }
  });
});

/** Request thua phải nhận 409, không phải lỗi database hay timeout. */
function expectOnlyConflicts(results: PromiseSettledResult<unknown>[]) {
  const unexpected = results
    .filter((r) => r.status === 'rejected')
    .map((r) => r.reason as unknown)
    .filter((reason) => !(reason instanceof ConflictException));
  expect(unexpected).toEqual([]);
}
