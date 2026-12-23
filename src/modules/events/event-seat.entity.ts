import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Booking } from '../bookings/booking.entity';
import { Event } from './event.entity';

export type SeatStatus = 'AVAILABLE' | 'HELD' | 'SOLD';

@Entity('event_seats')
@Unique('uq_event_seats_event_seat_code', ['eventId', 'seatCode'])
@Check('chk_event_seats_price', `price >= 0`)
// Database tự chặn trạng thái vô lý, ví dụ HELD mà không thuộc booking nào.
@Check(
  'chk_event_seats_state',
  `(status = 'AVAILABLE' AND booking_id IS NULL AND hold_expires_at IS NULL)
  OR (status = 'HELD' AND booking_id IS NOT NULL AND hold_expires_at IS NOT NULL)
  OR (status = 'SOLD' AND booking_id IS NOT NULL AND hold_expires_at IS NULL)`,
)
export class EventSeat {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'event_id', type: 'uuid' })
  eventId!: string;

  @ManyToOne(() => Event, { nullable: false })
  @JoinColumn({ name: 'event_id' })
  event?: Event;

  @Column({ name: 'seat_code', type: 'varchar', length: 20 })
  seatCode!: string;

  /** Số nguyên VND. */
  @Column({ type: 'integer' })
  price!: number;

  @Column({ type: 'varchar', length: 20, default: 'AVAILABLE' })
  status!: SeatStatus;

  @Index('idx_event_seats_booking_id')
  @Column({ name: 'booking_id', type: 'uuid', nullable: true })
  bookingId!: string | null;

  @ManyToOne(() => Booking, { nullable: true })
  @JoinColumn({ name: 'booking_id' })
  booking?: Booking | null;

  @Column({ name: 'hold_expires_at', type: 'timestamptz', nullable: true })
  holdExpiresAt!: Date | null;
}
