CREATE TABLE "app_state" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quote_requests" ALTER COLUMN "name" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "quote_requests" ALTER COLUMN "phone" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "quote_requests" ALTER COLUMN "use_case" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "quote_requests" ALTER COLUMN "budget" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD COLUMN "source" text DEFAULT 'form' NOT NULL;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD COLUMN "details" jsonb;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD COLUMN "hot" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD COLUMN "assigned_to" integer;--> statement-breakpoint
ALTER TABLE "quote_requests" ADD COLUMN "reminded_at" timestamp;--> statement-breakpoint
CREATE INDEX "quote_requests_phone_idx" ON "quote_requests" USING btree ("phone","created_at");--> statement-breakpoint
UPDATE "quote_requests" SET "hot" = true WHERE "budget" IN ('₹1.5 – 2.5 lakh', '₹2.5 – 4 lakh', 'Above ₹4 lakh');
