import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1798058293260 implements MigrationInterface {
  name = 'InitialSchema1798058293260';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "events" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "name" character varying(255) NOT NULL,
                "venue" character varying(255) NOT NULL,
                "starts_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "status" character varying(20) NOT NULL DEFAULT 'DRAFT',
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "chk_events_status" CHECK (status IN ('DRAFT', 'PUBLISHED', 'CANCELLED')),
                CONSTRAINT "PK_40731c7151fe4be3116e45ddf73" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "users" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "email" character varying(255) NOT NULL,
                "password_hash" character varying(255) NOT NULL,
                "role" character varying(20) NOT NULL DEFAULT 'USER',
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
                CONSTRAINT "chk_users_role" CHECK (role IN ('USER', 'ADMIN')),
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "bookings" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid NOT NULL,
                "event_id" uuid NOT NULL,
                "status" character varying(20) NOT NULL DEFAULT 'PENDING',
                "total" integer NOT NULL,
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "chk_bookings_total" CHECK (total >= 0),
                CONSTRAINT "chk_bookings_status" CHECK (
                    status IN ('PENDING', 'CONFIRMED', 'EXPIRED', 'CANCELLED')
                ),
                CONSTRAINT "PK_bee6805982cc1e248e94ce94957" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_bookings_user_id" ON "bookings" ("user_id")
        `);
    await queryRunner.query(`
            CREATE TABLE "event_seats" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "event_id" uuid NOT NULL,
                "seat_code" character varying(20) NOT NULL,
                "price" integer NOT NULL,
                "status" character varying(20) NOT NULL DEFAULT 'AVAILABLE',
                "booking_id" uuid,
                "hold_expires_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "uq_event_seats_event_seat_code" UNIQUE ("event_id", "seat_code"),
                CONSTRAINT "chk_event_seats_state" CHECK (
                    (
                        status = 'AVAILABLE'
                        AND booking_id IS NULL
                        AND hold_expires_at IS NULL
                    )
                    OR (
                        status = 'HELD'
                        AND booking_id IS NOT NULL
                        AND hold_expires_at IS NOT NULL
                    )
                    OR (
                        status = 'SOLD'
                        AND booking_id IS NOT NULL
                        AND hold_expires_at IS NULL
                    )
                ),
                CONSTRAINT "chk_event_seats_price" CHECK (price >= 0),
                CONSTRAINT "PK_4aa60cc347dddeeef92e1989e1e" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_event_seats_booking_id" ON "event_seats" ("booking_id")
        `);
    await queryRunner.query(`
            CREATE TABLE "booking_items" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "booking_id" uuid NOT NULL,
                "event_seat_id" uuid NOT NULL,
                "price" integer NOT NULL,
                CONSTRAINT "uq_booking_items_booking_seat" UNIQUE ("booking_id", "event_seat_id"),
                CONSTRAINT "PK_53d863efb388346f9bee6ec6701" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD CONSTRAINT "FK_64cd97487c5c42806458ab5520c" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "bookings"
            ADD CONSTRAINT "FK_976c0fe23c870f914acd2378e4e" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "event_seats"
            ADD CONSTRAINT "FK_c0bf9355892dbc07962668a97a9" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "event_seats"
            ADD CONSTRAINT "FK_9ffc2daf4c35485139b074ef670" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "booking_items"
            ADD CONSTRAINT "FK_ef31cb9266b7deb19ad60847479" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "booking_items"
            ADD CONSTRAINT "FK_bed0bf674c54bf792c6161f7f9f" FOREIGN KEY ("event_seat_id") REFERENCES "event_seats"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "booking_items" DROP CONSTRAINT "FK_bed0bf674c54bf792c6161f7f9f"
        `);
    await queryRunner.query(`
            ALTER TABLE "booking_items" DROP CONSTRAINT "FK_ef31cb9266b7deb19ad60847479"
        `);
    await queryRunner.query(`
            ALTER TABLE "event_seats" DROP CONSTRAINT "FK_9ffc2daf4c35485139b074ef670"
        `);
    await queryRunner.query(`
            ALTER TABLE "event_seats" DROP CONSTRAINT "FK_c0bf9355892dbc07962668a97a9"
        `);
    await queryRunner.query(`
            ALTER TABLE "bookings" DROP CONSTRAINT "FK_976c0fe23c870f914acd2378e4e"
        `);
    await queryRunner.query(`
            ALTER TABLE "bookings" DROP CONSTRAINT "FK_64cd97487c5c42806458ab5520c"
        `);
    await queryRunner.query(`
            DROP TABLE "booking_items"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_event_seats_booking_id"
        `);
    await queryRunner.query(`
            DROP TABLE "event_seats"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_bookings_user_id"
        `);
    await queryRunner.query(`
            DROP TABLE "bookings"
        `);
    await queryRunner.query(`
            DROP TABLE "users"
        `);
    await queryRunner.query(`
            DROP TABLE "events"
        `);
  }
}
