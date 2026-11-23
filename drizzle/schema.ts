import {
  boolean,
  decimal,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const profiles = mysqlTable("profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  username: varchar("username", { length: 32 }).notNull().unique(),
  bio: text("bio"),
  city: varchar("city", { length: 96 }),
  avatarUrl: text("avatarUrl"),
  coverUrl: text("coverUrl"),
  level: mysqlEnum("level", ["PRO", "ELITE", "MASTER"]).default("PRO").notNull(),
  xp: int("xp").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ usernameIdx: uniqueIndex("profiles_username_idx").on(table.username) }));

export const listings = mysqlTable("listings", {
  id: int("id").autoincrement().primaryKey(),
  sellerId: int("sellerId").notNull(),
  category: varchar("category", { length: 64 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  description: text("description").notNull(),
  brand: varchar("brand", { length: 96 }),
  model: varchar("model", { length: 96 }),
  condition: mysqlEnum("condition", ["Novo", "Seminovo", "Usado", "Para peças"]).default("Usado").notNull(),
  price: decimal("price", { precision: 12, scale: 2 }).notNull(),
  city: varchar("city", { length: 72 }).notNull(),
  state: varchar("state", { length: 2 }).notNull(),
  deliveryType: mysqlEnum("deliveryType", ["Entrega", "Retirada", "Entrega ou retirada"]).default("Entrega ou retirada").notNull(),
  warranty: varchar("warranty", { length: 160 }),
  invoice: boolean("invoice").default(false).notNull(),
  coverImageUrl: text("coverImageUrl"),
  status: mysqlEnum("status", ["pending", "published", "paused", "sold", "rejected"]).default("published").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ sellerIdx: index("listings_seller_idx").on(table.sellerId), searchIdx: index("listings_search_idx").on(table.category, table.status, table.createdAt) }));

export const listingImages = mysqlTable("listingImages", {
  id: int("id").autoincrement().primaryKey(),
  listingId: int("listingId").notNull(),
  url: text("url").notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
}, table => ({ listingIdx: index("listing_images_listing_idx").on(table.listingId) }));

export const favorites = mysqlTable("favorites", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  listingId: int("listingId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ userListing: uniqueIndex("favorites_user_listing_idx").on(table.userId, table.listingId) }));

export const posts = mysqlTable("posts", {
  id: int("id").autoincrement().primaryKey(),
  authorId: int("authorId").notNull(),
  category: varchar("category", { length: 64 }).notNull(),
  content: text("content").notNull(),
  mediaUrl: text("mediaUrl"),
  status: mysqlEnum("status", ["published", "pending", "removed"]).default("published").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ authorIdx: index("posts_author_idx").on(table.authorId), feedIdx: index("posts_feed_idx").on(table.status, table.createdAt) }));

export const postLikes = mysqlTable("postLikes", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  postId: int("postId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ userPost: uniqueIndex("post_likes_user_post_idx").on(table.userId, table.postId) }));

export const comments = mysqlTable("comments", {
  id: int("id").autoincrement().primaryKey(),
  postId: int("postId").notNull(),
  authorId: int("authorId").notNull(),
  parentId: int("parentId"),
  content: text("content").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ postIdx: index("comments_post_idx").on(table.postId, table.createdAt) }));

export const follows = mysqlTable("follows", {
  id: int("id").autoincrement().primaryKey(),
  followerId: int("followerId").notNull(),
  followingId: int("followingId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ relation: uniqueIndex("follows_relation_idx").on(table.followerId, table.followingId) }));

export const conversations = mysqlTable("conversations", {
  id: int("id").autoincrement().primaryKey(),
  buyerId: int("buyerId").notNull(),
  sellerId: int("sellerId").notNull(),
  listingId: int("listingId"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ participantsIdx: index("conversations_participants_idx").on(table.buyerId, table.sellerId, table.updatedAt) }));

export const messages = mysqlTable("messages", {
  id: int("id").autoincrement().primaryKey(),
  conversationId: int("conversationId").notNull(),
  senderId: int("senderId").notNull(),
  body: text("body").notNull(),
  readAt: timestamp("readAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ conversationIdx: index("messages_conversation_idx").on(table.conversationId, table.createdAt) }));

export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  recipientId: int("recipientId").notNull(),
  type: varchar("type", { length: 48 }).notNull(),
  title: varchar("title", { length: 140 }).notNull(),
  body: text("body").notNull(),
  href: varchar("href", { length: 180 }),
  isRead: boolean("isRead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ recipientIdx: index("notifications_recipient_idx").on(table.recipientId, table.isRead, table.createdAt) }));

export const xpEvents = mysqlTable("xpEvents", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  source: varchar("source", { length: 64 }).notNull(),
  amount: int("amount").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ userIdx: index("xp_events_user_idx").on(table.userId, table.createdAt) }));

export const membershipPlans = mysqlTable("membershipPlans", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 48 }).notNull().unique(),
  name: varchar("name", { length: 80 }).notNull(),
  description: text("description").notNull(),
  planType: mysqlEnum("planType", ["prime", "wepluss"]).notNull(),
  billingInterval: mysqlEnum("billingInterval", ["monthly", "annual"]).notNull(),
  price: decimal("price", { precision: 12, scale: 2 }),
  currency: varchar("currency", { length: 3 }).default("BRL").notNull(),
  benefits: text("benefits").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ catalogIdx: index("membership_plans_catalog_idx").on(table.isActive, table.sortOrder) }));

export const subscriptions = mysqlTable("subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  planId: int("planId").notNull(),
  status: mysqlEnum("status", ["pending", "active", "canceled", "expired", "payment_failed"]).default("pending").notNull(),
  provider: varchar("provider", { length: 32 }).default("stripe").notNull(),
  providerCustomerId: varchar("providerCustomerId", { length: 160 }),
  providerSubscriptionId: varchar("providerSubscriptionId", { length: 160 }),
  checkoutSessionId: varchar("checkoutSessionId", { length: 160 }),
  startedAt: timestamp("startedAt"),
  currentPeriodEnd: timestamp("currentPeriodEnd"),
  cancelAtPeriodEnd: boolean("cancelAtPeriodEnd").default(false).notNull(),
  canceledAt: timestamp("canceledAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ userIdx: index("subscriptions_user_idx").on(table.userId, table.status), providerIdx: index("subscriptions_provider_idx").on(table.providerSubscriptionId) }));

export const paymentEvents = mysqlTable("paymentEvents", {
  id: int("id").autoincrement().primaryKey(),
  provider: varchar("provider", { length: 32 }).default("stripe").notNull(),
  providerEventId: varchar("providerEventId", { length: 190 }).notNull().unique(),
  eventType: varchar("eventType", { length: 120 }).notNull(),
  processedAt: timestamp("processedAt").defaultNow().notNull(),
}, table => ({ providerEventIdx: uniqueIndex("payment_events_provider_event_idx").on(table.provider, table.providerEventId) }));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
