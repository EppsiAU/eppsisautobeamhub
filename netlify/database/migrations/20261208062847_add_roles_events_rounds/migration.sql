CREATE TABLE "events" (
	"id" serial PRIMARY KEY,
	"slug" text NOT NULL UNIQUE,
	"name" text NOT NULL,
	"series" text DEFAULT '' NOT NULL,
	"discipline" text NOT NULL,
	"class_name" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'upcoming' NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"reg_opens" date NOT NULL,
	"reg_closes" date NOT NULL,
	"submission_deadline" date NOT NULL,
	"max_entries" integer NOT NULL,
	"ruleset_id" text NOT NULL,
	"venue_summary" text DEFAULT '' NOT NULL,
	"image" text NOT NULL,
	"blurb" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"organisers" jsonb DEFAULT '[]' NOT NULL,
	"points_multiplier" integer DEFAULT 1 NOT NULL,
	"created_by" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rounds" (
	"id" serial PRIMARY KEY,
	"event_id" integer NOT NULL,
	"round" integer NOT NULL,
	"name" text NOT NULL,
	"venue" text DEFAULT '' NOT NULL,
	"date" date NOT NULL,
	"laps" integer,
	"status" text DEFAULT 'scheduled' NOT NULL,
	CONSTRAINT "rounds_event_round_key" UNIQUE("event_id","round")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "role" text DEFAULT 'user' NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "rounds" ADD CONSTRAINT "rounds_event_id_events_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE;