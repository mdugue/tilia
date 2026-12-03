ALTER TABLE `change_log` ADD `redone_at` integer;--> statement-breakpoint
CREATE INDEX `change_log_at_idx` ON `change_log` (`at`);