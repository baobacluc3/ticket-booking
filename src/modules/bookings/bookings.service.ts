import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { SeatsService } from '../events/seats.service';
import { BookingItem } from './booking-item.entity';
import { Booking } from './booking.entity';
import { OutboxMessage } from './outbox-message.entity';

const HOLD_MS = 10 * 60 * 1000;

@Injectable()
export class BookingsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly seatsService: SeatsService,
  ) {}

  async holdSeats(
    userId: string,
    eventId: string,
    seatIds: string[],
  ): Promise<Booking> {
    return this.dataSource.transaction(async (manager) => {
      const { seats, now } = await this.seatsService.lockFreeSeats(
        manager,
        eventId,
        seatIds,
      );
      const expiresAt = new Date(now.getTime() + HOLD_MS);

      const booking = await manager.save(
        manager.create(Booking, {
          userId,
          eventId,
          status: 'PENDING',
          total: seats.reduce((sum, seat) => sum + seat.price, 0),
          expiresAt,
        }),
      );
      await manager.insert(
        BookingItem,
        seats.map((seat) => ({
          bookingId: booking.id,
          eventSeatId: seat.id,
          price: seat.price,
        })),
      );
      await this.seatsService.markHeld(manager, seatIds, booking.id, expiresAt);
      await manager.insert(OutboxMessage, {
        type: 'booking.created',
        payload: { bookingId: booking.id },
      });

      return booking;
    });
  }
}
