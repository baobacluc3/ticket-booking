import { DataSourceOptions } from 'typeorm';
import { BookingItem } from '../modules/bookings/booking-item.entity';
import { Booking } from '../modules/bookings/booking.entity';
import { OutboxMessage } from '../modules/bookings/outbox-message.entity';
import { EventSeat } from '../modules/events/event-seat.entity';
import { Event } from '../modules/events/event.entity';
import { CreateSeatHolds1790000000000 } from './migrations/1790000000000-CreateSeatHolds';

// A function, so tests can set DATABASE_URL before the app reads it.
export function databaseOptions(): DataSourceOptions {
  return {
    type: 'postgres',
    url:
      process.env.DATABASE_URL ??
      'postgres://ticket:ticket@localhost:5432/ticket_booking',
    entities: [Event, EventSeat, Booking, BookingItem, OutboxMessage],
    migrations: [CreateSeatHolds1790000000000],
    synchronize: false,
    extra: { max: 20 }, // connections in the pool
  };
}
