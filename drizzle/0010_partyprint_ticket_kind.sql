-- A ticket's kind: 'manual' for tickets the team opens, 'contact' for the task the site opens
-- when a visitor saves contact details and does not finish the order form.
ALTER TABLE `tickets` ADD COLUMN `kind` text DEFAULT 'manual' NOT NULL;
--> statement-breakpoint
CREATE INDEX `tickets_kind_status` ON `tickets` (`kind`,`status`);
