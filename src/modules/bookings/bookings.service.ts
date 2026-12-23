import { Injectable, NotImplementedException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Booking } from './booking.entity';

export const HOLD_MINUTES = 10;

export interface HoldSeatsInput {
  userId: string;
  eventId: string;
  seatIds: string[];
}

@Injectable()
export class BookingsService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * BÀI TẬP CỦA BẠN: xem docs/exercises/01-giu-ghe.md
   * Chạy `npm run exercise:hold` để kiểm tra.
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  holdSeats(input: HoldSeatsInput): Promise<Booking> {
    return Promise.reject(new NotImplementedException('Chưa viết holdSeats'));
  }
}
