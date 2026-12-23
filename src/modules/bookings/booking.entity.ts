import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Event } from '../events/event.entity';
import { User } from '../users/user.entity';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'EXPIRED' | 'CANCELLED';

@Entity('bookings')
@Check(
  'chk_bookings_status',
  `status IN ('PENDING', 'CONFIRMED', 'EXPIRED', 'CANCELLED')`,
)
@Check('chk_bookings_total', `total >= 0`)
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('idx_bookings_user_id')
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'event_id', type: 'uuid' })
  eventId!: string;

  @ManyToOne(() => Event, { nullable: false })
  @JoinColumn({ name: 'event_id' })
  event?: Event;

  @Column({ type: 'varchar', length: 20, default: 'PENDING' })
  status!: BookingStatus;

  /** Số nguyên VND. */
  @Column({ type: 'integer' })
  total!: number;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
