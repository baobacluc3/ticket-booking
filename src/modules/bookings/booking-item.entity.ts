import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('booking_items')
export class BookingItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'booking_id' })
  bookingId: string;

  @Column('uuid', { name: 'event_seat_id' })
  eventSeatId: string;

  @Column('integer')
  price: number;
}
