import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { EventsService } from './events.service';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  @ApiOperation({ summary: 'Danh sách sự kiện đang mở bán' })
  findPublished() {
    return this.events.findPublished();
  }

  @Get(':id/seats')
  @ApiOperation({ summary: 'Danh sách ghế của một sự kiện' })
  findSeats(@Param('id', ParseUUIDPipe) id: string) {
    return this.events.findSeats(id);
  }
}
