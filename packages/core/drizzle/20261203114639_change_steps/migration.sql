CREATE TABLE `change_steps` (
	`id` text PRIMARY KEY,
	`at` integer NOT NULL,
	`toggles` text DEFAULT '[]' NOT NULL
);
--> statement-breakpoint
INSERT INTO `change_steps` (`id`, `at`, `toggles`)
	SELECT `transaction_id`, min(`at`),
		CASE WHEN max(`undone_at`) IS NULL THEN '[]' ELSE json_array(max(`undone_at`)) END
	FROM `change_log` GROUP BY `transaction_id`;
--> statement-breakpoint
INSERT INTO `change_steps` (`id`, `at`, `toggles`)
	SELECT `key`, CAST(`value` AS INTEGER),
		json_array(CAST(substr(`value`, instr(`value`, '/') + 1) AS INTEGER))
	FROM `tree_meta` WHERE `key` = 'history_dropped_undo';
--> statement-breakpoint
INSERT INTO `change_steps` (`id`, `at`)
	SELECT `key`, `updated_at` FROM `tree_meta` WHERE `key` = 'history_unlogged';
--> statement-breakpoint
DELETE FROM `tree_meta` WHERE `key` IN ('history_dropped_undo', 'history_unlogged');
--> statement-breakpoint
DROP INDEX `change_log_at_idx`;--> statement-breakpoint
ALTER TABLE `change_log` DROP COLUMN `redone_at`;