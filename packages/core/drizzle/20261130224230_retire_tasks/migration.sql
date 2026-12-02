DROP TABLE `research_tasks`;--> statement-breakpoint
DELETE FROM `change_log` WHERE `table_name` = 'research_tasks';--> statement-breakpoint
DELETE FROM `search_index` WHERE `kind` = 'task';