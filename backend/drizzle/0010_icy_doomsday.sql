ALTER TABLE "staff_audit" ADD COLUMN "category" text DEFAULT 'account' NOT NULL;--> statement-breakpoint
CREATE INDEX "staff_audit_category_idx" ON "staff_audit" USING btree ("category","created_at");--> statement-breakpoint
UPDATE "staff_audit" SET "category" = 'login' WHERE "event" IN ('Signed in', 'Failed sign-in', 'Failed 2FA code', 'Used a recovery code', 'Signed out everywhere', 'Locked: too many wrong passwords', 'Locked: too many wrong codes');--> statement-breakpoint
UPDATE "staff_audit" SET "category" = 'delete' WHERE "event" = 'Account removed';
