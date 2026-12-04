ALTER TABLE "sheet_products" ADD COLUMN "mpn" text;--> statement-breakpoint
ALTER TABLE "sheet_products" ADD COLUMN "backup_url" text;--> statement-breakpoint
ALTER TABLE "sheet_products" ADD COLUMN "live_price_paise" integer;--> statement-breakpoint
ALTER TABLE "sheet_products" ADD COLUMN "live_source" text;--> statement-breakpoint
ALTER TABLE "sheet_products" ADD COLUMN "live_status" text;--> statement-breakpoint
ALTER TABLE "sheet_products" ADD COLUMN "live_checked_at" timestamp;