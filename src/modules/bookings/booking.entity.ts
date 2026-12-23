import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'EXPIRED' | 'CANCELLED';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'user_id' })
  userId: string;

  @Column('uuid', { name: 'event_id' })
  eventId: string;

  @Column('text', { default: 'PENDING' })
  status: BookingStatus;

  @Column('integer')
  total: number;

  @Column('timestamptz', { name: 'expires_at' })
  expiresAt: Date;
}
