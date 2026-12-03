CREATE TABLE `change_steps` (
	`id` text PRIMARY KEY,
	`at` integer NOT NULL,
	`undone_at` integer,
	`redone_at` integer
);
--> statement-breakpoint
INSERT INTO `change_steps` (`id`, `at`, `undone_at`, `redone_at`)
	SELECT `transaction_id`, min(`at`), max(`undone_at`), max(`redone_at`)
	FROM `change_log` GROUP BY `transaction_id`;
--> statement-breakpoint
INSERT INTO `change_steps` (`id`, `at`, `undone_at`)
	SELECT `key`, CAST(`value` AS INTEGER),
		CAST(substr(`value`, instr(`value`, '/') + 1) AS INTEGER)
	FROM `tree_meta` WHERE `key` = 'history_dropped_undo';
--> statement-breakpoint
INSERT INTO `change_steps` (`id`, `at`)
	SELECT `key`, `updated_at` FROM `tree_meta` WHERE `key` = 'history_unlogged';
--> statement-breakpoint
DELETE FROM `tree_meta` WHERE `key` IN ('history_dropped_undo', 'history_unlogged');
--> statement-breakpoint
DROP INDEX `change_log_at_idx`;--> statement-breakpoint
CREATE INDEX `change_steps_at_idx` ON `change_steps` (`at`);--> statement-breakpoint
ALTER TABLE `change_log` DROP COLUMN `redone_at`;