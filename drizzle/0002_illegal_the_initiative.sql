CREATE TABLE `membershipPlans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(48) NOT NULL,
	`name` varchar(80) NOT NULL,
	`description` text NOT NULL,
	`planType` enum('prime','wepluss') NOT NULL,
	`billingInterval` enum('monthly','annual') NOT NULL,
	`price` decimal(12,2),
	`currency` varchar(3) NOT NULL DEFAULT 'BRL',
	`benefits` text NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `membershipPlans_id` PRIMARY KEY(`id`),
	CONSTRAINT `membershipPlans_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `paymentEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`provider` varchar(32) NOT NULL DEFAULT 'stripe',
	`providerEventId` varchar(190) NOT NULL,
	`eventType` varchar(120) NOT NULL,
	`processedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `paymentEvents_id` PRIMARY KEY(`id`),
	CONSTRAINT `paymentEvents_providerEventId_unique` UNIQUE(`providerEventId`),
	CONSTRAINT `payment_events_provider_event_idx` UNIQUE(`provider`,`providerEventId`)
);
--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`planId` int NOT NULL,
	`status` enum('pending','active','canceled','expired','payment_failed') NOT NULL DEFAULT 'pending',
	`provider` varchar(32) NOT NULL DEFAULT 'stripe',
	`providerCustomerId` varchar(160),
	`providerSubscriptionId` varchar(160),
	`checkoutSessionId` varchar(160),
	`startedAt` timestamp,
	`currentPeriodEnd` timestamp,
	`canceledAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `subscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `membership_plans_catalog_idx` ON `membershipPlans` (`isActive`,`sortOrder`);--> statement-breakpoint
CREATE INDEX `subscriptions_user_idx` ON `subscriptions` (`userId`,`status`);--> statement-breakpoint
CREATE INDEX `subscriptions_provider_idx` ON `subscriptions` (`providerSubscriptionId`);