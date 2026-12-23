import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSeatHolds1790000000000 implements MigrationInterface {
  name = 'CreateSeatHolds1790000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE events (
        id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name       text NOT NULL,
        venue      text NOT NULL,
        starts_at  timestamptz NOT NULL,
        status     text NOT NULL DEFAULT 'DRAFT'
                   CHECK (status IN ('DRAFT', 'PUBLISHED', 'CANCELLED'))
      );

      CREATE TABLE bookings (
        id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id     uuid NOT NULL,
        event_id    uuid NOT NULL REFERENCES events (id),
        status      text NOT NULL DEFAULT 'PENDING'
                    CHECK (status IN ('PENDING', 'CONFIRMED', 'EXPIRED', 'CANCELLED')),
        total       integer NOT NULL CHECK (total >= 0),
        expires_at  timestamptz NOT NULL,
        created_at  timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE event_seats (
        id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        event_id         uuid NOT NULL REFERENCES events (id),
        seat_code        text NOT NULL,
        price            integer NOT NULL CHECK (price >= 0),
        status           text NOT NULL DEFAULT 'AVAILABLE',
        booking_id       uuid REFERENCES bookings (id),
        hold_expires_at  timestamptz,
        UNIQUE (event_id, seat_code),
        CONSTRAINT event_seats_state_check CHECK (
          (status = 'AVAILABLE' AND booking_id IS NULL     AND hold_expires_at IS NULL) OR
          (status = 'HELD'      AND booking_id IS NOT NULL AND hold_expires_at IS NOT NULL) OR
          (status = 'SOLD'      AND booking_id IS NOT NULL AND hold_expires_at IS NULL)
        )
      );

      CREATE TABLE booking_items (
        id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        booking_id     uuid NOT NULL REFERENCES bookings (id),
        event_seat_id  uuid NOT NULL REFERENCES event_seats (id),
        price          integer NOT NULL CHECK (price >= 0),
        UNIQUE (booking_id, event_seat_id)
      );

      CREATE TABLE outbox (
        id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        type          text NOT NULL,
        payload       jsonb NOT NULL,
        created_at    timestamptz NOT NULL DEFAULT now(),
        processed_at  timestamptz
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE outbox;
      DROP TABLE booking_items;
      DROP TABLE event_seats;
      DROP TABLE bookings;
      DROP TABLE events;
    `);
  }
}
