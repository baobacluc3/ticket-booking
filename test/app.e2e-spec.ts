import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/setup-app';
import { createEventWithSeats } from './support/fixtures';

describe('App (e2e)', () => {
  let app: INestApplication<App>;
  let db: DataSource;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    setupApp(app);
    await app.init();
    db = app.get(DataSource);
  });

  afterAll(() => app.close());

  it('GET /health kiểm tra Postgres, và Redis nếu có cấu hình', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(200);
    expect(response.body).toMatchObject({
      status: 'ok',
      details: {
        postgres: { status: 'up' },
        ...(process.env.REDIS_URL && { redis: { status: 'up' } }),
      },
    });
  });

  it('migration khớp với entity', async () => {
    const { upQueries } = await db.driver.createSchemaBuilder().log();
    expect(upQueries.map((q) => q.query)).toEqual([]);
  });

  it('chỉ liệt kê sự kiện đã publish', async () => {
    const { event } = await createEventWithSeats(db, []);
    const { event: draft } = await createEventWithSeats(db, [], 'DRAFT');

    const response = await request(app.getHttpServer())
      .get('/events')
      .expect(200);
    const ids = (response.body as { id: string }[]).map((e) => e.id);
    expect(ids).toContain(event.id);
    expect(ids).not.toContain(draft.id);
  });

  it('trả về ghế của sự kiện', async () => {
    const { event, seats } = await createEventWithSeats(db, [500_000]);
    await request(app.getHttpServer())
      .get(`/events/${event.id}/seats`)
      .expect(200)
      .expect([
        {
          id: seats[0].id,
          seatCode: 'A1',
          price: 500_000,
          status: 'AVAILABLE',
        },
      ]);
  });

  it('trả 404 khi không có sự kiện, 400 khi id sai định dạng', async () => {
    const server = app.getHttpServer();
    await request(server).get(`/events/${randomUUID()}/seats`).expect(404);
    await request(server).get('/events/abc/seats').expect(400);
  });

  it('database từ chối ghế HELD không thuộc booking nào', async () => {
    const { seats } = await createEventWithSeats(db, [500_000]);
    await expect(
      db.query(`UPDATE event_seats SET status = 'HELD' WHERE id = $1`, [
        seats[0].id,
      ]),
    ).rejects.toThrow('chk_event_seats_state');
  });
});
