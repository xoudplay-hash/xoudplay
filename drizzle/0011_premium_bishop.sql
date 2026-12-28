CREATE TABLE `accountActionTokens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`purpose` enum('email_verification','guardian_consent','password_reset') NOT NULL,
	`recipientEmail` varchar(320) NOT NULL,
	`tokenHash` varchar(64) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`usedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `accountActionTokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `accountActionTokens_tokenHash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `accountStatus` enum('pending_confirmation','active','suspended','blocked') NOT NULL DEFAULT 'active';--> statement-breakpoint
ALTER TABLE `users` ADD `birthDate` timestamp;--> statement-breakpoint
ALTER TABLE `users` ADD `guardianEmail` varchar(320);--> statement-breakpoint
ALTER TABLE `users` ADD `parentalConsentAt` timestamp;--> statement-breakpoint
ALTER TABLE `users` ADD `authVersion` int DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `accountActionTokens` ADD CONSTRAINT `accountActionTokens_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `accountActionTokens_user_purpose_idx` ON `accountActionTokens` (`userId`,`purpose`);