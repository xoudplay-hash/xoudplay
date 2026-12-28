ALTER TABLE `userBadges` MODIFY COLUMN `category` enum('verified','seller','influencer','company','subscriber','special') NOT NULL;--> statement-breakpoint
ALTER TABLE `identityFrames` ADD `rarity` enum('common','rare','epic','legendary','exclusive') DEFAULT 'common' NOT NULL;--> statement-breakpoint
ALTER TABLE `profiles` ADD `iconKey` varchar(80) DEFAULT 'kobbi' NOT NULL;--> statement-breakpoint
ALTER TABLE `userBadges` ADD CONSTRAINT `userBadges_user_badge_unique` UNIQUE(`userId`,`badgeKey`);