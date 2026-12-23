import { randomUUID } from 'node:crypto';
import { AddressInfo } from 'node:net';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import {
  PostgreSqlContainer,
  StartedPostgreSqlContainer,
} from '@testcontainers/postgresql';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { EventSeat } from '../src/modules/events/event-seat.entity';
import { Event } from '../src/modules/events/event.entity';

export class TestApp {
  private constructor(
    private readonly container: StartedPostgreSqlContainer,
    private readonly app: NestExpressApplication,
    readonly db: DataSource,
    readonly url: string,
  ) {}

  static async start(): Promise<TestApp> {
    const container = await new PostgreSqlContainer(
      'postgres:17-alpine',
    ).start();
    process.env.DATABASE_URL = container.getConnectionUri();

    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app = module.createNestApplication<NestExpressApplication>();
    await app.listen(0, '127.0.0.1');

    const db = app.get(DataSource);
    await db.runMigrations();
    // Open all 20 pooled connections now. With a cold pool, the first request
    // finishes before the others connect, and a missing lock goes unnoticed.
    await Promise.all(
      Array.from({ length: 20 }, () => db.query('SELECT pg_sleep(0.2)')),
    );
    const { port } = app.getHttpServer().address() as AddressInfo;
    return new TestApp(container, app, db, `http://127.0.0.1:${port}`);
  }

  async stop(): Promise<void> {
    await this.app.close();
    await this.container.stop();
  }

  /** Creates a new event with `count` free seats, so tests never share seats. */
  async createSeats(count: number): Promise<EventSeat[]> {
    const event = await this.db.manager.save(
      this.db.manager.create(Event, {
        name: 'Test event',
        venue: 'Test venue',
        startsAt: new Date('2030-01-01T12:00:00Z'),
        status: 'PUBLISHED',
      }),
    );
    return this.db.manager.save(
      Array.from({ length: count }, (_, i) =>
        this.db.manager.create(EventSeat, {
          eventId: event.id,
          seatCode: `A${i + 1}`,
          price: 500_000,
        }),
      ),
    );
  }

  /** Sends one hold request as a new user and returns the HTTP status. */
  async hold(seats: EventSeat[]): Promise<number> {
    const response = await fetch(`${this.url}/bookings`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-user-id': randomUUID(),
      },
      body: JSON.stringify({
        eventId: seats[0].eventId,
        seatIds: seats.map((seat) => seat.id),
      }),
    });
    await response.text();
    return response.status;
  }
}

/** Turns [201, 409, 409] into { 201: 1, 409: 2 }. */
export function countByStatus(statuses: number[]): Record<number, number> {
  const counts: Record<number, number> = {};
  for (const status of statuses) counts[status] = (counts[status] ?? 0) + 1;
  return counts;
}
