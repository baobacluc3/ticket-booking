import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { EventSeat } from '../events/event-seat.entity';
import { Booking } from './booking.entity';

@Entity('booking_items')
@Unique('uq_booking_items_booking_seat', ['bookingId', 'eventSeatId'])
export class BookingItem {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'booking_id', type: 'uuid' })
  bookingId!: string;

  @ManyToOne(() => Booking, { nullable: false })
  @JoinColumn({ name: 'booking_id' })
  booking?: Booking;

  @Column({ name: 'event_seat_id', type: 'uuid' })
  eventSeatId!: string;

  @ManyToOne(() => EventSeat, { nullable: false })
  @JoinColumn({ name: 'event_seat_id' })
  eventSeat?: EventSeat;

  /** Giá lúc đặt, số nguyên VND. Giá ghế đổi sau này không ảnh hưởng. */
  @Column({ type: 'integer' })
  price!: number;
}
