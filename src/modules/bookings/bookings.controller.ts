import { Body, Controller, ParseUUIDPipe, Post } from '@nestjs/common';
import { UserId } from '../../common/user-id.decorator';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './create-booking.dto';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  create(@UserId(ParseUUIDPipe) userId: string, @Body() dto: CreateBookingDto) {
    return this.bookingsService.holdSeats(userId, dto.eventId, dto.seatIds);
  }
}
