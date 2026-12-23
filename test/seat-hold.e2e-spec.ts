import { BookingItem } from '../src/modules/bookings/booking-item.entity';
import { Booking } from '../src/modules/bookings/booking.entity';
import { OutboxMessage } from '../src/modules/bookings/outbox-message.entity';
import { EventSeat } from '../src/modules/events/event-seat.entity';
import { countByStatus, TestApp } from './test-app';

describe('Seat holds under concurrency (e2e)', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await TestApp.start();
  }, 120_000);

  afterAll(async () => {
    await app?.stop();
  });

  it('gives one seat to exactly 1 of 500 concurrent requests', async () => {
    const [seat] = await app.createSeats(1);

    const statuses = await Promise.all(
      Array.from({ length: 500 }, () => app.hold([seat])),
    );

    expect(countByStatus(statuses)).toEqual({ 201: 1, 409: 499 });

    // The responses can look right while the data is wrong, so check both.
    const bookings = await app.db.manager.findBy(Booking, {
      eventId: seat.eventId,
    });
    expect(bookings).toHaveLength(1);
    expect(bookings[0]).toMatchObject({ status: 'PENDING', total: 500_000 });

    const saved = await app.db.manager.findOneByOrFail(EventSeat, {
      id: seat.id,
    });
    expect(saved).toMatchObject({
      status: 'HELD',
      bookingId: bookings[0].id,
      holdExpiresAt: bookings[0].expiresAt,
    });
    expect(
      await app.db.manager.countBy(BookingItem, { eventSeatId: seat.id }),
    ).toBe(1);

    const messages = await app.db.manager.find(OutboxMessage);
    expect(messages.map((message) => message.payload)).toEqual([
      { bookingId: bookings[0].id },
    ]);
  }, 60_000);

  it('lets 100 concurrent requests for 100 different seats all succeed', async () => {
    const seats = await app.createSeats(100);

    const statuses = await Promise.all(seats.map((seat) => app.hold([seat])));

    expect(countByStatus(statuses)).toEqual({ 201: 100 });
  });

  it('does not deadlock when requests list the same seats in opposite order', async () => {
    const seats = await app.createSeats(10);
    const reversed = [...seats].reverse();

    const statuses = await Promise.all(
      Array.from({ length: 100 }, (_, i) =>
        app.hold(i % 2 === 0 ? seats : reversed),
      ),
    );

    // A deadlock would show up here as a 500.
    expect(countByStatus(statuses)).toEqual({ 201: 1, 409: 99 });
    // PostgreSQL takes 1 second to detect each deadlock, so allow extra time.
  }, 120_000);

  it('holds no seat when one of the requested seats is taken', async () => {
    const [taken, free] = await app.createSeats(2);
    expect(await app.hold([taken])).toBe(201);

    expect(await app.hold([taken, free])).toBe(409);

    const saved = await app.db.manager.findOneByOrFail(EventSeat, {
      id: free.id,
    });
    expect(saved.status).toBe('AVAILABLE');
  });

  it('gives an expired hold to exactly 1 of 50 concurrent requests', async () => {
    const [seat] = await app.createSeats(1);
    expect(await app.hold([seat])).toBe(201);
    await app.db.query(
      `UPDATE event_seats SET hold_expires_at = now() - interval '1 second' WHERE id = $1`,
      [seat.id],
    );

    const statuses = await Promise.all(
      Array.from({ length: 50 }, () => app.hold([seat])),
    );

    expect(countByStatus(statuses)).toEqual({ 201: 1, 409: 49 });
  });

  it('rejects a request that lists the same seat twice', async () => {
    const [seat] = await app.createSeats(1);

    expect(await app.hold([seat, seat])).toBe(400);
  });

  it('rejects a request without a user id', async () => {
    const response = await fetch(`${app.url}/bookings`, { method: 'POST' });

    expect(response.status).toBe(400);
  });
});
