import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type SeatStatus = 'AVAILABLE' | 'HELD' | 'SOLD';

@Entity('event_seats')
export class EventSeat {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'event_id' })
  eventId: string;

  @Column('text', { name: 'seat_code' })
  seatCode: string;

  @Column('integer')
  price: number;

  @Column('text', { default: 'AVAILABLE' })
  status: SeatStatus;

  @Column('uuid', { name: 'booking_id', nullable: true })
  bookingId: string | null;

  @Column('timestamptz', { name: 'hold_expires_at', nullable: true })
  holdExpiresAt: Date | null;
}
