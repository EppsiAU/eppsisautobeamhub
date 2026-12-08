CREATE TABLE "round_results" (
	"id" serial PRIMARY KEY,
	"round_id" integer NOT NULL,
	"position" integer NOT NULL,
	"user_id" integer,
	"driver_name" text NOT NULL,
	"nationality" text,
	"team" text DEFAULT '' NOT NULL,
	"car" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'finished' NOT NULL,
	"time_ms" integer,
	"laps_down" integer DEFAULT 0 NOT NULL,
	"fastest_lap_ms" integer,
	CONSTRAINT "round_results_round_position_key" UNIQUE("round_id","position")
);
--> statement-breakpoint
CREATE TABLE "rulesets" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"version" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"max_hp_per_tonne" integer NOT NULL,
	"min_weight_kg" integer NOT NULL,
	"max_displacement_cc" integer NOT NULL,
	"tyre_front_base_mm" integer NOT NULL,
	"tyre_rear_base_mm" integer NOT NULL,
	"tyre_ref_weight_kg" integer NOT NULL,
	"tyre_per_hundred_kg_mm" integer NOT NULL,
	"tyre_max_mm" integer NOT NULL,
	"model_year_min" integer NOT NULL,
	"model_year_max" integer NOT NULL,
	"drivetrains" jsonb DEFAULT '[]' NOT NULL,
	"aspirations" jsonb DEFAULT '[]' NOT NULL,
	"fuels" jsonb DEFAULT '[]' NOT NULL,
	"max_quality_points" integer NOT NULL,
	"max_price" integer NOT NULL,
	"game_version" text DEFAULT '' NOT NULL,
	"history" jsonb DEFAULT '[]' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rounds" ADD COLUMN "results_published" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "round_results_user_id_idx" ON "round_results" ("user_id");--> statement-breakpoint
ALTER TABLE "round_results" ADD CONSTRAINT "round_results_round_id_rounds_id_fkey" FOREIGN KEY ("round_id") REFERENCES "rounds"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "round_results" ADD CONSTRAINT "round_results_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;
--> statement-breakpoint
-- Seed the rulesets that used to be hard-coded so existing events keep pointing at a real ruleset.
INSERT INTO "rulesets" ("id", "name", "version", "summary", "max_hp_per_tonne", "min_weight_kg", "max_displacement_cc", "tyre_front_base_mm", "tyre_rear_base_mm", "tyre_ref_weight_kg", "tyre_per_hundred_kg_mm", "tyre_max_mm", "model_year_min", "model_year_max", "drivetrains", "aspirations", "fuels", "max_quality_points", "max_price", "game_version", "history") VALUES
('ab-gt-26', 'Autobeam GT', 'rev C', 'Front- or mid-engined grand tourers with a strict power-to-weight cap and progressive tyre allowance.', 312, 1180, 5200, 245, 275, 1200, 10, 315, 2012, 2026, '["RWD","AWD"]'::jsonb, '["Naturally aspirated","Turbocharged"]'::jsonb, '["Super unleaded","Premium unleaded"]'::jsonb, 3, 185000, 'Automation 4.3 · BeamNG 0.36', '[{"version":"rev C","date":"2026-11-02","note":"Power cap lowered from 320 to 312 hp/t after Round 1 balance review."},{"version":"rev B","date":"2026-09-14","note":"Rear tyre base widened to 275 mm; AWD permitted with 40 kg ballast."},{"version":"rev A","date":"2026-08-01","note":"Initial publication."}]'::jsonb),
('ab-hill-open', 'Hillclimb Open', 'rev A', 'Short-wheelbase road cars for timed mountain runs. Light, nimble and road-legal trims only.', 245, 850, 2500, 205, 215, 950, 10, 245, 1985, 2005, '["FWD","RWD","AWD"]'::jsonb, '["Naturally aspirated","Turbocharged"]'::jsonb, '["Regular unleaded","Super unleaded"]'::jsonb, 2, 42000, 'Automation 4.3 · BeamNG 0.36', '[{"version":"rev A","date":"2026-11-20","note":"Initial publication."}]'::jsonb),
('ab-hatch-16', 'Hatch 1.6', 'rev B', 'Front-wheel-drive hatchbacks under 1.6 litres. Spec-tyre racing on a budget.', 175, 980, 1600, 195, 195, 1000, 5, 215, 1995, 2015, '["FWD"]'::jsonb, '["Naturally aspirated"]'::jsonb, '["Regular unleaded"]'::jsonb, 0, 24500, 'Automation 4.3 · BeamNG 0.36', '[{"version":"rev B","date":"2026-12-01","note":"Model year window extended to 2015."},{"version":"rev A","date":"2025-12-10","note":"Initial publication."}]'::jsonb),
('ab-endurance', 'Endurance Prototype', 'rev D', 'Closed-cockpit prototypes built for reliability. Fuel economy and service intervals matter as much as pace.', 520, 930, 4000, 285, 315, 950, 15, 345, 2018, 2026, '["RWD"]'::jsonb, '["Naturally aspirated","Turbocharged"]'::jsonb, '["Race fuel"]'::jsonb, 5, 900000, 'Automation 4.3 · BeamNG 0.35', '[{"version":"rev D","date":"2026-09-28","note":"Minimum weight +20 kg; refuelling stops mandatory every 50 minutes."},{"version":"rev C","date":"2025-10-03","note":"Displacement limit reduced to 4.0 L."}]'::jsonb),
('ab-touring', 'Touring Car', 'rev B', 'Four-door saloons on a level playing field. Contact is expected, retirements are not.', 230, 1250, 2000, 235, 235, 1250, 5, 255, 2000, 2020, '["FWD","RWD"]'::jsonb, '["Turbocharged"]'::jsonb, '["Super unleaded"]'::jsonb, 1, 60000, 'Automation 4.3 · BeamNG 0.35', '[{"version":"rev B","date":"2026-07-22","note":"Turbocharged engines mandatory."},{"version":"rev A","date":"2025-06-30","note":"Initial publication."}]'::jsonb)
ON CONFLICT ("id") DO NOTHING;
