CREATE TABLE "comments" (
	"id" serial PRIMARY KEY NOT NULL,
	"postId" integer NOT NULL,
	"authorId" integer NOT NULL,
	"parentId" integer,
	"content" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversations" (
	"id" serial PRIMARY KEY NOT NULL,
	"buyerId" integer NOT NULL,
	"sellerId" integer NOT NULL,
	"listingId" integer,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "favorites" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"listingId" integer NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "follows" (
	"id" serial PRIMARY KEY NOT NULL,
	"followerId" integer NOT NULL,
	"followingId" integer NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "listingImages" (
	"id" serial PRIMARY KEY NOT NULL,
	"listingId" integer NOT NULL,
	"url" text NOT NULL,
	"sortOrder" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "listings" (
	"id" serial PRIMARY KEY NOT NULL,
	"sellerId" integer NOT NULL,
	"category" varchar(64) NOT NULL,
	"title" varchar(160) NOT NULL,
	"description" text NOT NULL,
	"brand" varchar(96),
	"model" varchar(96),
	"condition" varchar(32) DEFAULT 'Usado' NOT NULL,
	"price" numeric(12, 2) NOT NULL,
	"city" varchar(72) NOT NULL,
	"state" varchar(2) NOT NULL,
	"deliveryType" varchar(32) DEFAULT 'Entrega ou retirada' NOT NULL,
	"warranty" varchar(160),
	"invoice" boolean DEFAULT false NOT NULL,
	"coverImageUrl" text,
	"status" varchar(32) DEFAULT 'published' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "membershipPlans" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(48) NOT NULL,
	"name" varchar(80) NOT NULL,
	"description" text NOT NULL,
	"planType" varchar(32) NOT NULL,
	"billingInterval" varchar(32) NOT NULL,
	"price" numeric(12, 2),
	"currency" varchar(3) DEFAULT 'BRL' NOT NULL,
	"benefits" text NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"sortOrder" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "membershipPlans_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"conversationId" integer NOT NULL,
	"senderId" integer NOT NULL,
	"body" text NOT NULL,
	"readAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"recipientId" integer NOT NULL,
	"type" varchar(48) NOT NULL,
	"title" varchar(140) NOT NULL,
	"body" text NOT NULL,
	"href" varchar(180),
	"isRead" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paymentEvents" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider" varchar(32) DEFAULT 'stripe' NOT NULL,
	"providerEventId" varchar(190) NOT NULL,
	"eventType" varchar(120) NOT NULL,
	"processedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "paymentEvents_providerEventId_unique" UNIQUE("providerEventId")
);
--> statement-breakpoint
CREATE TABLE "postLikes" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"postId" integer NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"authorId" integer NOT NULL,
	"category" varchar(64) NOT NULL,
	"content" text NOT NULL,
	"mediaUrl" text,
	"status" varchar(32) DEFAULT 'published' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"username" varchar(32) NOT NULL,
	"bio" text,
	"city" varchar(96),
	"avatarUrl" text,
	"coverUrl" text,
	"level" varchar(32) DEFAULT 'PRO' NOT NULL,
	"xp" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_userId_unique" UNIQUE("userId"),
	CONSTRAINT "profiles_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"planId" integer NOT NULL,
	"status" varchar(32) DEFAULT 'pending' NOT NULL,
	"provider" varchar(32) DEFAULT 'stripe' NOT NULL,
	"providerCustomerId" varchar(160),
	"providerSubscriptionId" varchar(160),
	"checkoutSessionId" varchar(160),
	"startedAt" timestamp,
	"currentPeriodEnd" timestamp,
	"cancelAtPeriodEnd" boolean DEFAULT false NOT NULL,
	"canceledAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"authUserId" uuid NOT NULL,
	"openId" varchar(64) NOT NULL,
	"name" text,
	"email" varchar(320),
	"loginMethod" varchar(64),
	"role" varchar(32) DEFAULT 'user' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"lastSignedIn" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_authUserId_unique" UNIQUE("authUserId"),
	CONSTRAINT "users_openId_unique" UNIQUE("openId")
);
--> statement-breakpoint
CREATE TABLE "xpEvents" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"source" varchar(64) NOT NULL,
	"amount" integer NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "comments_post_idx" ON "comments" USING btree ("postId","createdAt");--> statement-breakpoint
CREATE INDEX "conversations_participants_idx" ON "conversations" USING btree ("buyerId","sellerId","updatedAt");--> statement-breakpoint
CREATE UNIQUE INDEX "favorites_user_listing_idx" ON "favorites" USING btree ("userId","listingId");--> statement-breakpoint
CREATE UNIQUE INDEX "follows_relation_idx" ON "follows" USING btree ("followerId","followingId");--> statement-breakpoint
CREATE INDEX "listing_images_listing_idx" ON "listingImages" USING btree ("listingId");--> statement-breakpoint
CREATE INDEX "listings_seller_idx" ON "listings" USING btree ("sellerId");--> statement-breakpoint
CREATE INDEX "listings_search_idx" ON "listings" USING btree ("category","status","createdAt");--> statement-breakpoint
CREATE INDEX "membership_plans_catalog_idx" ON "membershipPlans" USING btree ("isActive","sortOrder");--> statement-breakpoint
CREATE INDEX "messages_conversation_idx" ON "messages" USING btree ("conversationId","createdAt");--> statement-breakpoint
CREATE INDEX "notifications_recipient_idx" ON "notifications" USING btree ("recipientId","isRead","createdAt");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_events_provider_event_idx" ON "paymentEvents" USING btree ("provider","providerEventId");--> statement-breakpoint
CREATE UNIQUE INDEX "post_likes_user_post_idx" ON "postLikes" USING btree ("userId","postId");--> statement-breakpoint
CREATE INDEX "posts_author_idx" ON "posts" USING btree ("authorId");--> statement-breakpoint
CREATE INDEX "posts_feed_idx" ON "posts" USING btree ("status","createdAt");--> statement-breakpoint
CREATE UNIQUE INDEX "profiles_username_idx" ON "profiles" USING btree ("username");--> statement-breakpoint
CREATE INDEX "subscriptions_user_idx" ON "subscriptions" USING btree ("userId","status");--> statement-breakpoint
CREATE INDEX "subscriptions_provider_idx" ON "subscriptions" USING btree ("providerSubscriptionId");--> statement-breakpoint
CREATE INDEX "xp_events_user_idx" ON "xpEvents" USING btree ("userId","createdAt");