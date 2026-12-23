import { ConflictException, Injectable } from '@nestjs/common';
import { EntityManager, In } from 'typeorm';
import { EventSeat } from './event-seat.entity';

@Injectable()
export class SeatsService {
  /**
   * Locks the seats until the caller's transaction ends, then checks them.
   * `manager` must belong to an open transaction.
   */
  async lockFreeSeats(
    manager: EntityManager,
    eventId: string,
    seatIds: string[],
  ): Promise<{ seats: EventSeat[]; now: Date }> {
    const seats = await manager.find(EventSeat, {
      where: { eventId, id: In(seatIds) },
      order: { id: 'ASC' }, // every request locks in the same order
      lock: { mode: 'pessimistic_write' }, // FOR UPDATE
    });

    // Read the clock after the lock: we may have waited for it.
    const [{ now }] = await manager.query<{ now: Date }[]>(
      'SELECT clock_timestamp() AS now',
    );

    const allFree =
      seats.length === seatIds.length &&
      seats.every((seat) => this.isFree(seat, now));
    if (!allFree) {
      throw new ConflictException('One or more seats are not available');
    }
    return { seats, now };
  }

  async markHeld(
    manager: EntityManager,
    seatIds: string[],
    bookingId: string,
    holdExpiresAt: Date,
  ): Promise<void> {
    await manager.update(
      EventSeat,
      { id: In(seatIds) },
      { status: 'HELD', bookingId, holdExpiresAt },
    );
  }

  private isFree(seat: EventSeat, now: Date): boolean {
    if (seat.status === 'AVAILABLE') return true;
    return (
      seat.status === 'HELD' &&
      seat.holdExpiresAt !== null &&
      seat.holdExpiresAt <= now
    );
  }
}
