import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED';

@Entity('events')
export class Event {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text')
  name: string;

  @Column('text')
  venue: string;

  @Column('timestamptz', { name: 'starts_at' })
  startsAt: Date;

  @Column('text', { default: 'DRAFT' })
  status: EventStatus;
}
