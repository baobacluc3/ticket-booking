import type { DataSourceOptions } from 'typeorm';
import { Booking } from '../modules/bookings/booking.entity';
import { BookingItem } from '../modules/bookings/booking-item.entity';
import { Event } from '../modules/events/event.entity';
import { EventSeat } from '../modules/events/event-seat.entity';
import { User } from '../modules/users/user.entity';
import { migrations } from './migrations';

/** Dùng chung cho app, CLI migration, seed và test. */
export function databaseOptions(url: string) {
  return {
    type: 'postgres',
    url,
    entities: [User, Event, EventSeat, Booking, BookingItem],
    migrations,
    // Schema chỉ thay đổi qua migration, không để TypeORM tự sửa bảng.
    synchronize: false,
    // gen_random_uuid() có sẵn từ Postgres 13, không cần cài extension.
    uuidExtension: 'pgcrypto',
    installExtensions: false,
  } satisfies DataSourceOptions;
}
