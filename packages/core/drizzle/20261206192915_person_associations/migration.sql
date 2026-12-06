CREATE TABLE `person_associations` (
	`id` text PRIMARY KEY,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`person_id` text NOT NULL,
	`associate_id` text NOT NULL,
	`role` text DEFAULT 'other' NOT NULL,
	`role_detail` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`extensions` text,
	CONSTRAINT `fk_person_associations_person_id_persons_id_fk` FOREIGN KEY (`person_id`) REFERENCES `persons`(`id`),
	CONSTRAINT `fk_person_associations_associate_id_persons_id_fk` FOREIGN KEY (`associate_id`) REFERENCES `persons`(`id`)
);
--> statement-breakpoint
CREATE INDEX `person_associations_person_idx` ON `person_associations` (`person_id`);--> statement-breakpoint
CREATE INDEX `person_associations_associate_idx` ON `person_associations` (`associate_id`);