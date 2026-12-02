CREATE TABLE `event_participants` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`event_id` text NOT NULL,
	`person_id` text,
	`person_phrase` text,
	`age` text,
	`role` text DEFAULT 'principal' NOT NULL,
	`role_detail` text,
	`note` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`extensions` text,
	FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`person_id`) REFERENCES `persons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `event_participants_event_idx` ON `event_participants` (`event_id`);--> statement-breakpoint
CREATE INDEX `event_participants_person_idx` ON `event_participants` (`person_id`);--> statement-breakpoint
CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`type` text NOT NULL,
	`custom_label` text,
	`family_id` text,
	`date_value` text,
	`date_sort_min` integer,
	`date_sort_max` integer,
	`place_id` text,
	`value` text,
	`description` text,
	`cause` text,
	`agency` text,
	`address` text,
	`gedcom_tag` text,
	`is_negated` integer DEFAULT false NOT NULL,
	`uid` text,
	`is_primary` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`extensions` text,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`place_id`) REFERENCES `places`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `events_family_idx` ON `events` (`family_id`);--> statement-breakpoint
CREATE INDEX `events_place_idx` ON `events` (`place_id`);--> statement-breakpoint
CREATE INDEX `events_type_idx` ON `events` (`type`);--> statement-breakpoint
CREATE INDEX `events_sort_idx` ON `events` (`date_sort_min`);--> statement-breakpoint
CREATE TABLE `place_names` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`place_id` text NOT NULL,
	`name` text NOT NULL,
	`language` text,
	`date_value` text,
	`date_sort_min` integer,
	`date_sort_max` integer,
	FOREIGN KEY (`place_id`) REFERENCES `places`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `place_names_place_idx` ON `place_names` (`place_id`);--> statement-breakpoint
CREATE TABLE `places` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`parent_id` text,
	`name` text NOT NULL,
	`type` text DEFAULT 'other' NOT NULL,
	`lat` real,
	`lng` real,
	`gov_id` text,
	`extensions` text
);
--> statement-breakpoint
CREATE INDEX `places_parent_idx` ON `places` (`parent_id`);--> statement-breakpoint
CREATE INDEX `places_name_idx` ON `places` (`name`);--> statement-breakpoint
CREATE TABLE `citation_links` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`citation_id` text NOT NULL,
	`target_kind` text NOT NULL,
	`target_id` text NOT NULL,
	`extensions` text,
	FOREIGN KEY (`citation_id`) REFERENCES `citations`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `citation_links_citation_idx` ON `citation_links` (`citation_id`);--> statement-breakpoint
CREATE INDEX `citation_links_target_idx` ON `citation_links` (`target_kind`,`target_id`);--> statement-breakpoint
CREATE TABLE `citations` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`source_id` text NOT NULL,
	`page` text,
	`date_value` text,
	`date_sort_min` integer,
	`date_sort_max` integer,
	`transcription` text,
	`transcription_status` text DEFAULT 'manual' NOT NULL,
	`quality` integer,
	`url` text,
	`note` text,
	`extensions` text,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `citations_source_idx` ON `citations` (`source_id`);--> statement-breakpoint
CREATE TABLE `media_items` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`sha256` text NOT NULL,
	`file_extension` text NOT NULL,
	`mime_type` text NOT NULL,
	`original_name` text,
	`byte_size` integer NOT NULL,
	`width` integer,
	`height` integer,
	`title` text,
	`description` text,
	`date_value` text,
	`date_sort_min` integer,
	`date_sort_max` integer,
	`thumbnail_data_url` text,
	`transcription` text,
	`transcription_status` text DEFAULT 'manual' NOT NULL,
	`derived_from_id` text,
	`derivative_kind` text,
	`uid` text,
	`gedcom_xref` text,
	`extensions` text
);
--> statement-breakpoint
CREATE INDEX `media_items_sha_idx` ON `media_items` (`sha256`);--> statement-breakpoint
CREATE TABLE `media_links` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`media_id` text NOT NULL,
	`target_kind` text NOT NULL,
	`target_id` text NOT NULL,
	`crop_rect` text,
	`caption` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`extensions` text,
	FOREIGN KEY (`media_id`) REFERENCES `media_items`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `media_links_media_idx` ON `media_links` (`media_id`);--> statement-breakpoint
CREATE INDEX `media_links_target_idx` ON `media_links` (`target_kind`,`target_id`);--> statement-breakpoint
CREATE TABLE `repositories` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`name` text NOT NULL,
	`address` text,
	`url` text,
	`email` text,
	`phone` text,
	`note` text,
	`uid` text,
	`gedcom_xref` text,
	`extensions` text
);
--> statement-breakpoint
CREATE TABLE `research_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`target_kind` text NOT NULL,
	`target_id` text NOT NULL,
	`body` text NOT NULL,
	`gedcom_xref` text,
	`extensions` text
);
--> statement-breakpoint
CREATE INDEX `research_notes_target_idx` ON `research_notes` (`target_kind`,`target_id`);--> statement-breakpoint
CREATE TABLE `research_tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`target_kind` text,
	`target_id` text,
	`title` text NOT NULL,
	`description` text,
	`status` text DEFAULT 'open' NOT NULL,
	`priority` text DEFAULT 'normal' NOT NULL,
	`completed_at` integer
);
--> statement-breakpoint
CREATE INDEX `research_tasks_target_idx` ON `research_tasks` (`target_kind`,`target_id`);--> statement-breakpoint
CREATE INDEX `research_tasks_status_idx` ON `research_tasks` (`status`);--> statement-breakpoint
CREATE TABLE `sources` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`repository_id` text,
	`title` text NOT NULL,
	`abbreviation` text,
	`author` text,
	`publication` text,
	`call_number` text,
	`type` text DEFAULT 'other' NOT NULL,
	`text` text,
	`note` text,
	`uid` text,
	`gedcom_xref` text,
	`extensions` text,
	FOREIGN KEY (`repository_id`) REFERENCES `repositories`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `sources_repository_idx` ON `sources` (`repository_id`);--> statement-breakpoint
CREATE TABLE `families` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`type` text DEFAULT 'unknown' NOT NULL,
	`uid` text,
	`gedcom_xref` text,
	`extensions` text
);
--> statement-breakpoint
CREATE INDEX `families_deleted_idx` ON `families` (`deleted_at`);--> statement-breakpoint
CREATE TABLE `family_children` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`family_id` text NOT NULL,
	`child_id` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`relation_to_partner1` text DEFAULT 'biological' NOT NULL,
	`relation_to_partner2` text DEFAULT 'biological' NOT NULL,
	`extensions` text,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`child_id`) REFERENCES `persons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `family_children_family_idx` ON `family_children` (`family_id`);--> statement-breakpoint
CREATE INDEX `family_children_child_idx` ON `family_children` (`child_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `family_children_unique_idx` ON `family_children` (`family_id`,`child_id`);--> statement-breakpoint
CREATE TABLE `family_partners` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`family_id` text NOT NULL,
	`person_id` text NOT NULL,
	`slot` integer NOT NULL,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`person_id`) REFERENCES `persons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `family_partners_family_idx` ON `family_partners` (`family_id`);--> statement-breakpoint
CREATE INDEX `family_partners_person_idx` ON `family_partners` (`person_id`);--> statement-breakpoint
CREATE TABLE `person_names` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`person_id` text NOT NULL,
	`type` text DEFAULT 'birth' NOT NULL,
	`is_primary` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`prefix` text,
	`given` text,
	`call_name` text,
	`nickname` text,
	`surname_prefix` text,
	`surname` text,
	`suffix` text,
	`language` text,
	`date_value` text,
	`soundex_surname` text,
	`cologne_surname` text,
	`soundex_given` text,
	`cologne_given` text,
	`extensions` text,
	FOREIGN KEY (`person_id`) REFERENCES `persons`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `person_names_person_idx` ON `person_names` (`person_id`);--> statement-breakpoint
CREATE INDEX `person_names_surname_idx` ON `person_names` (`surname`);--> statement-breakpoint
CREATE INDEX `person_names_cologne_idx` ON `person_names` (`cologne_surname`);--> statement-breakpoint
CREATE INDEX `person_names_soundex_idx` ON `person_names` (`soundex_surname`);--> statement-breakpoint
CREATE TABLE `persons` (
	`id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`sex` text DEFAULT 'U' NOT NULL,
	`is_living` integer,
	`is_private` integer DEFAULT false NOT NULL,
	`uid` text,
	`gedcom_xref` text,
	`primary_media_id` text,
	`extensions` text
);
--> statement-breakpoint
CREATE INDEX `persons_deleted_idx` ON `persons` (`deleted_at`);--> statement-breakpoint
CREATE TABLE `change_log` (
	`id` text PRIMARY KEY NOT NULL,
	`at` integer NOT NULL,
	`transaction_id` text NOT NULL,
	`table_name` text NOT NULL,
	`entity_id` text NOT NULL,
	`operation` text NOT NULL,
	`before` text
);
--> statement-breakpoint
CREATE INDEX `change_log_entity_idx` ON `change_log` (`table_name`,`entity_id`);--> statement-breakpoint
CREATE INDEX `change_log_transaction_idx` ON `change_log` (`transaction_id`);--> statement-breakpoint
CREATE TABLE `tree_meta` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer NOT NULL
);
