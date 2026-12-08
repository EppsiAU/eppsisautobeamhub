ALTER TABLE "rulesets" ADD COLUMN "tech" jsonb DEFAULT '{}' NOT NULL;--> statement-breakpoint
-- "AWD" is now split into the four Automation AWD types; rulesets that allowed AWD allow all four.
UPDATE "rulesets"
SET "drivetrains" = ("drivetrains" - 'AWD') || '["AWD Viscous","AWD Helical","AWD On Demand","AWD Advanced"]'::jsonb
WHERE "drivetrains" @> '["AWD"]'::jsonb;
