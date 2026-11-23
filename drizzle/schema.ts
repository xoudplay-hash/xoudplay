import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
  numeric,
  serial,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  authUserId: uuid("authUserId").notNull().unique(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: varchar("role", { length: 32 }).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().unique(),
  username: varchar("username", { length: 32 }).notNull().unique(),
  bio: text("bio"),
  city: varchar("city", { length: 96 }),
  avatarUrl: text("avatarUrl"),
  coverUrl: text("coverUrl"),
  level: varchar("level", { length: 32 }).default("PRO").notNull(),
  xp: integer("xp").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => ({ usernameIdx: uniqueIndex("profiles_username_idx").on(table.username) }));

export const listings = pgTable("listings", {
  id: serial("id").primaryKey(),
  sellerId: integer("sellerId").notNull(),
  category: varchar("category", { length: 64 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  description: text("description").notNull(),
  brand: varchar("brand", { length: 96 }),
  model: varchar("model", { length: 96 }),
  condition: varchar("condition", { length: 32 }).default("Usado").notNull(),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  city: varchar("city", { length: 72 }).notNull(),
  state: varchar("state", { length: 2 }).notNull(),
  deliveryType: varchar("deliveryType", { length: 32 }).default("Entrega ou retirada").notNull(),
  warranty: varchar("warranty", { length: 160 }),
  invoice: boolean("invoice").default(false).notNull(),
  coverImageUrl: text("coverImageUrl"),
  status: varchar("status", { length: 32 }).default("published").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => ({ sellerIdx: index("listings_seller_idx").on(table.sellerId), searchIdx: index("listings_search_idx").on(table.category, table.status, table.createdAt) }));

export const listingImages = pgTable("listingImages", {
  id: serial("id").primaryKey(),
  listingId: integer("listingId").notNull(),
  url: text("url").notNull(),
  sortOrder: integer("sortOrder").default(0).notNull(),
}, table => ({ listingIdx: index("listing_images_listing_idx").on(table.listingId) }));

export const favorites = pgTable("favorites", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  listingId: integer("listingId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ userListing: uniqueIndex("favorites_user_listing_idx").on(table.userId, table.listingId) }));

export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  authorId: integer("authorId").notNull(),
  category: varchar("category", { length: 64 }).notNull(),
  content: text("content").notNull(),
  mediaUrl: text("mediaUrl"),
  status: varchar("status", { length: 32 }).default("published").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => ({ authorIdx: index("posts_author_idx").on(table.authorId), feedIdx: index("posts_feed_idx").on(table.status, table.createdAt) }));

export const postLikes = pgTable("postLikes", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  postId: integer("postId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ userPost: uniqueIndex("post_likes_user_post_idx").on(table.userId, table.postId) }));

export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  postId: integer("postId").notNull(),
  authorId: integer("authorId").notNull(),
  parentId: integer("parentId"),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ postIdx: index("comments_post_idx").on(table.postId, table.createdAt) }));

export const follows = pgTable("follows", {
  id: serial("id").primaryKey(),
  followerId: integer("followerId").notNull(),
  followingId: integer("followingId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ relation: uniqueIndex("follows_relation_idx").on(table.followerId, table.followingId) }));

export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  buyerId: integer("buyerId").notNull(),
  sellerId: integer("sellerId").notNull(),
  listingId: integer("listingId"),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ participantsIdx: index("conversations_participants_idx").on(table.buyerId, table.sellerId, table.updatedAt) }));

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversationId").notNull(),
  senderId: integer("senderId").notNull(),
  body: text("body").notNull(),
  readAt: timestamp("readAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ conversationIdx: index("messages_conversation_idx").on(table.conversationId, table.createdAt) }));

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  recipientId: integer("recipientId").notNull(),
  type: varchar("type", { length: 48 }).notNull(),
  title: varchar("title", { length: 140 }).notNull(),
  body: text("body").notNull(),
  href: varchar("href", { length: 180 }),
  isRead: boolean("isRead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ recipientIdx: index("notifications_recipient_idx").on(table.recipientId, table.isRead, table.createdAt) }));

export const xpEvents = pgTable("xpEvents", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  source: varchar("source", { length: 64 }).notNull(),
  amount: integer("amount").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ userIdx: index("xp_events_user_idx").on(table.userId, table.createdAt) }));

export const membershipPlans = pgTable("membershipPlans", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 48 }).notNull().unique(),
  name: varchar("name", { length: 80 }).notNull(),
  description: text("description").notNull(),
  planType: varchar("planType", { length: 32 }).notNull(),
  billingInterval: varchar("billingInterval", { length: 32 }).notNull(),
  price: numeric("price", { precision: 12, scale: 2 }),
  currency: varchar("currency", { length: 3 }).default("BRL").notNull(),
  benefits: text("benefits").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  sortOrder: integer("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => ({ catalogIdx: index("membership_plans_catalog_idx").on(table.isActive, table.sortOrder) }));

export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  planId: integer("planId").notNull(),
  status: varchar("status", { length: 32 }).default("pending").notNull(),
  provider: varchar("provider", { length: 32 }).default("stripe").notNull(),
  providerCustomerId: varchar("providerCustomerId", { length: 160 }),
  providerSubscriptionId: varchar("providerSubscriptionId", { length: 160 }),
  checkoutSessionId: varchar("checkoutSessionId", { length: 160 }),
  startedAt: timestamp("startedAt"),
  currentPeriodEnd: timestamp("currentPeriodEnd"),
  cancelAtPeriodEnd: boolean("cancelAtPeriodEnd").default(false).notNull(),
  canceledAt: timestamp("canceledAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => ({ userIdx: index("subscriptions_user_idx").on(table.userId, table.status), providerIdx: index("subscriptions_provider_idx").on(table.providerSubscriptionId) }));

export const paymentEvents = pgTable("paymentEvents", {
  id: serial("id").primaryKey(),
  provider: varchar("provider", { length: 32 }).default("stripe").notNull(),
  providerEventId: varchar("providerEventId", { length: 190 }).notNull().unique(),
  eventType: varchar("eventType", { length: 120 }).notNull(),
  processedAt: timestamp("processedAt").defaultNow().notNull(),
}, table => ({ providerEventIdx: uniqueIndex("payment_events_provider_event_idx").on(table.provider, table.providerEventId) }));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
