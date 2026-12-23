import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Event } from './event.entity';
import { EventSeat } from './event-seat.entity';

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event) private readonly events: Repository<Event>,
    @InjectRepository(EventSeat)
    private readonly seats: Repository<EventSeat>,
  ) {}

  /** Chưa phân trang: đó là việc của tuần 3. */
  findPublished(): Promise<Event[]> {
    return this.events.find({
      where: { status: 'PUBLISHED' },
      order: { startsAt: 'ASC' },
      take: 50,
    });
  }

  async findSeats(eventId: string): Promise<EventSeat[]> {
    const published = await this.events.existsBy({
      id: eventId,
      status: 'PUBLISHED',
    });
    if (!published) throw new NotFoundException('Không tìm thấy sự kiện');

    return this.seats.find({
      select: { id: true, seatCode: true, price: true, status: true },
      where: { eventId },
      order: { seatCode: 'ASC' },
    });
  }
}
