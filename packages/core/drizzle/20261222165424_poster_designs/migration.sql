CREATE TABLE `poster_designs` (
	`id` text PRIMARY KEY,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`name` text,
	`person_id` text NOT NULL,
	`kind` text NOT NULL,
	`part` text NOT NULL,
	`settings` text NOT NULL,
	`preview` text
);
--> statement-breakpoint
CREATE INDEX `poster_designs_person_idx` ON `poster_designs` (`person_id`);