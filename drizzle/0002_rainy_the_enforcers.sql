CREATE TABLE `identityFrames` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(80) NOT NULL,
	`name` varchar(100) NOT NULL,
	`category` enum('seller','subscriber','influencer','special') NOT NULL,
	`description` text NOT NULL,
	`cssToken` varchar(80) NOT NULL,
	`requiredLevel` int,
	`requiredPlan` varchar(40),
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `identityFrames_id` PRIMARY KEY(`id`),
	CONSTRAINT `identityFrames_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `influencers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`category` varchar(50) NOT NULL DEFAULT 'official',
	`status` enum('active','revoked') NOT NULL DEFAULT 'active',
	`grantedBy` int,
	`grantedAt` timestamp NOT NULL DEFAULT (now()),
	`revokedAt` timestamp,
	CONSTRAINT `influencers_id` PRIMARY KEY(`id`),
	CONSTRAINT `influencers_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `kobbiCoinRedemptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`rewardProductId` int NOT NULL,
	`coins` int NOT NULL,
	`status` enum('pending','fulfilled','cancelled') NOT NULL DEFAULT 'pending',
	`idempotencyKey` varchar(180) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `kobbiCoinRedemptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `kobbiCoinRedemptions_idempotencyKey_unique` UNIQUE(`idempotencyKey`)
);
--> statement-breakpoint
CREATE TABLE `kobbiCoinTransactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` enum('earn','redeem','reversal','expire','adjustment') NOT NULL,
	`coins` int NOT NULL,
	`eligibleCents` int NOT NULL DEFAULT 0,
	`orderId` int,
	`redemptionId` int,
	`idempotencyKey` varchar(180) NOT NULL,
	`status` enum('pending','posted','reversed') NOT NULL DEFAULT 'posted',
	`metadata` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `kobbiCoinTransactions_id` PRIMARY KEY(`id`),
	CONSTRAINT `kobbiCoinTransactions_idempotencyKey_unique` UNIQUE(`idempotencyKey`)
);
--> statement-breakpoint
CREATE TABLE `kobbiCoinWallets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`balance` int NOT NULL DEFAULT 0,
	`eligibleCents` int NOT NULL DEFAULT 0,
	`totalEarned` int NOT NULL DEFAULT 0,
	`totalUsed` int NOT NULL DEFAULT 0,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `kobbiCoinWallets_id` PRIMARY KEY(`id`),
	CONSTRAINT `kobbiCoinWallets_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `profileNameChanges` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`oldName` varchar(120) NOT NULL,
	`newName` varchar(120) NOT NULL,
	`changedAt` timestamp NOT NULL DEFAULT (now()),
	`nextAllowedAt` timestamp NOT NULL,
	CONSTRAINT `profileNameChanges_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rewardProducts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`description` text NOT NULL,
	`coinCost` int NOT NULL,
	`stock` int NOT NULL DEFAULT 0,
	`coverUrl` text,
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `rewardProducts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sellerCommissionRates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`level` int NOT NULL,
	`percent` decimal(5,2) NOT NULL,
	`updatedBy` int,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sellerCommissionRates_id` PRIMARY KEY(`id`),
	CONSTRAINT `sellerCommissionRates_level_unique` UNIQUE(`level`)
);
--> statement-breakpoint
CREATE TABLE `sellerLevels` (
	`id` int AUTO_INCREMENT NOT NULL,
	`level` int NOT NULL,
	`minXp` int NOT NULL,
	`title` varchar(80) NOT NULL,
	`commissionPercent` decimal(5,2) NOT NULL,
	`frameKey` varchar(80) NOT NULL,
	`active` boolean NOT NULL DEFAULT true,
	CONSTRAINT `sellerLevels_id` PRIMARY KEY(`id`),
	CONSTRAINT `sellerLevels_level_unique` UNIQUE(`level`)
);
--> statement-breakpoint
CREATE TABLE `sellerXpEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sellerId` int NOT NULL,
	`eventType` varchar(60) NOT NULL,
	`xp` int NOT NULL,
	`referenceId` varchar(120),
	`idempotencyKey` varchar(180) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sellerXpEvents_id` PRIMARY KEY(`id`),
	CONSTRAINT `sellerXpEvents_idempotencyKey_unique` UNIQUE(`idempotencyKey`)
);
--> statement-breakpoint
CREATE TABLE `subscriptionPlans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(40) NOT NULL,
	`name` varchar(80) NOT NULL,
	`price` decimal(8,2) NOT NULL,
	`frameKey` varchar(80) NOT NULL,
	`discountPercent` decimal(5,2) NOT NULL DEFAULT '0',
	`active` boolean NOT NULL DEFAULT true,
	CONSTRAINT `subscriptionPlans_id` PRIMARY KEY(`id`),
	CONSTRAINT `subscriptionPlans_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`planId` int NOT NULL,
	`status` enum('active','past_due','cancelled','expired') NOT NULL DEFAULT 'active',
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`renewsAt` timestamp NOT NULL,
	`endedAt` timestamp,
	`providerSubscriptionId` varchar(180),
	CONSTRAINT `subscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `userBadges` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`badgeKey` varchar(80) NOT NULL,
	`label` varchar(100) NOT NULL,
	`category` enum('verified','seller','influencer','subscriber','special') NOT NULL,
	`grantedBy` int,
	`grantedAt` timestamp NOT NULL DEFAULT (now()),
	`revokedAt` timestamp,
	CONSTRAINT `userBadges_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `userFrames` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`frameId` int NOT NULL,
	`source` varchar(50) NOT NULL,
	`equipped` boolean NOT NULL DEFAULT false,
	`unlockedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `userFrames_id` PRIMARY KEY(`id`),
	CONSTRAINT `userFrames_user_frame_unique` UNIQUE(`userId`,`frameId`)
);
--> statement-breakpoint
ALTER TABLE `profiles` ADD `displayName` varchar(120);--> statement-breakpoint
ALTER TABLE `profiles` ADD `coverUrl` text;--> statement-breakpoint
ALTER TABLE `influencers` ADD CONSTRAINT `influencers_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `influencers` ADD CONSTRAINT `influencers_grantedBy_users_id_fk` FOREIGN KEY (`grantedBy`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `kobbiCoinRedemptions` ADD CONSTRAINT `kobbiCoinRedemptions_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `kobbiCoinRedemptions` ADD CONSTRAINT `kobbiCoinRedemptions_rewardProductId_rewardProducts_id_fk` FOREIGN KEY (`rewardProductId`) REFERENCES `rewardProducts`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `kobbiCoinTransactions` ADD CONSTRAINT `kobbiCoinTransactions_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `kobbiCoinTransactions` ADD CONSTRAINT `kobbiCoinTransactions_orderId_orders_id_fk` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `kobbiCoinWallets` ADD CONSTRAINT `kobbiCoinWallets_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `profileNameChanges` ADD CONSTRAINT `profileNameChanges_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sellerCommissionRates` ADD CONSTRAINT `sellerCommissionRates_updatedBy_users_id_fk` FOREIGN KEY (`updatedBy`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `sellerXpEvents` ADD CONSTRAINT `sellerXpEvents_sellerId_users_id_fk` FOREIGN KEY (`sellerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `subscriptions` ADD CONSTRAINT `subscriptions_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `subscriptions` ADD CONSTRAINT `subscriptions_planId_subscriptionPlans_id_fk` FOREIGN KEY (`planId`) REFERENCES `subscriptionPlans`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `userBadges` ADD CONSTRAINT `userBadges_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `userBadges` ADD CONSTRAINT `userBadges_grantedBy_users_id_fk` FOREIGN KEY (`grantedBy`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `userFrames` ADD CONSTRAINT `userFrames_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `userFrames` ADD CONSTRAINT `userFrames_frameId_identityFrames_id_fk` FOREIGN KEY (`frameId`) REFERENCES `identityFrames`(`id`) ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `kobbiCoinTransactions_user_created_idx` ON `kobbiCoinTransactions` (`userId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `profileNameChanges_user_idx` ON `profileNameChanges` (`userId`,`changedAt`);--> statement-breakpoint
CREATE INDEX `sellerXpEvents_seller_idx` ON `sellerXpEvents` (`sellerId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `subscriptions_user_status_idx` ON `subscriptions` (`userId`,`status`);--> statement-breakpoint
CREATE INDEX `userBadges_user_active_idx` ON `userBadges` (`userId`,`revokedAt`);