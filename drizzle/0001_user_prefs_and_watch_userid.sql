CREATE TABLE "user_preferences" (
  "user_id" text PRIMARY KEY NOT NULL,
  "notify_email" text NOT NULL,
  "ntfy_topic" text,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

ALTER TABLE "watches" ADD COLUMN "user_id" text NOT NULL DEFAULT '';
ALTER TABLE "watches" DROP COLUMN IF EXISTS "notify_email";
