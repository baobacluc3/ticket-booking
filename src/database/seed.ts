import dataSource from './data-source';
import { EventSeat } from '../modules/events/event-seat.entity';
import { Event } from '../modules/events/event.entity';

async function seed() {
  await dataSource.initialize();
  const event = await dataSource.manager.save(
    dataSource.manager.create(Event, {
      name: 'Demo concert',
      venue: 'Hanoi Opera House',
      startsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      status: 'PUBLISHED',
    }),
  );
  const seats = await dataSource.manager.save(
    ['A1', 'A2', 'A3'].map((seatCode) =>
      dataSource.manager.create(EventSeat, {
        eventId: event.id,
        seatCode,
        price: 500_000,
      }),
    ),
  );
  console.log('event', event.id);
  seats.forEach((seat) => console.log(seat.seatCode, seat.id));
  await dataSource.destroy();
}

void seed();
