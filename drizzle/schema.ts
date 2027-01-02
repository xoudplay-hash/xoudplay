import {
  AnyMySqlColumn,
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
  passwordHash: varchar("passwordHash", { length: 255 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "seller_pending", "seller", "moderator", "admin"]).default("user").notNull(),
  accountStatus: mysqlEnum("accountStatus", ["pending_confirmation", "active", "suspended", "blocked"]).default("active").notNull(),
  birthDate: timestamp("birthDate"),
  guardianEmail: varchar("guardianEmail", { length: 320 }),
  parentalConsentAt: timestamp("parentalConsentAt"),
  authVersion: int("authVersion").default(0).notNull(),
  emailVerifiedAt: timestamp("emailVerifiedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
}, table => ({ emailUnique: uniqueIndex("users_email_unique").on(table.email) }));

export const accountActionTokens = mysqlTable("accountActionTokens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  purpose: mysqlEnum("purpose", ["email_verification", "guardian_consent", "password_reset"]).notNull(),
  recipientEmail: varchar("recipientEmail", { length: 320 }).notNull(),
  tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ userPurposeIdx: index("accountActionTokens_user_purpose_idx").on(table.userId, table.purpose) }));

export const profiles = mysqlTable("profiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  username: varchar("username", { length: 32 }).notNull().unique(),
  displayName: varchar("displayName", { length: 120 }),
  iconKey: varchar("iconKey", { length: 80 }).default("kobbi").notNull(),
  bio: text("bio"),
  websiteUrl: varchar("websiteUrl", { length: 255 }),
  avatarUrl: text("avatarUrl"),
  coverUrl: text("coverUrl"),
  coverMediaType: mysqlEnum("coverMediaType", ["image", "video"]).default("image").notNull(),
  city: varchar("city", { length: 120 }),
  state: varchar("state", { length: 80 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const sellerProfiles = mysqlTable("sellerProfiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  legalName: varchar("legalName", { length: 180 }).notNull(),
  birthDate: timestamp("birthDate").notNull(),
  cpfLast4: varchar("cpfLast4", { length: 4 }).notNull(),
  verificationStatus: mysqlEnum("verificationStatus", ["incomplete", "pending", "under_review", "approved", "rejected", "suspended", "blocked"]).default("pending").notNull(),
  accountStatus: mysqlEnum("accountStatus", ["active", "suspended", "blocked"]).default("active").notNull(),
  isVerified: boolean("isVerified").default(false).notNull(),
  reviewerNote: text("reviewerNote"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const sellerDocuments = mysqlTable("sellerDocuments", {
  id: int("id").autoincrement().primaryKey(),
  sellerId: int("sellerId").notNull().references(() => sellerProfiles.id, { onDelete: "cascade" }),
  documentType: varchar("documentType", { length: 80 }).notNull(),
  storageKey: text("storageKey").notNull(),
  status: mysqlEnum("status", ["pending", "submitted", "under_review", "approved", "rejected", "expired"]).default("pending").notNull(),
  reviewerNote: text("reviewerNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  reviewedAt: timestamp("reviewedAt"),
}, table => ({ sellerStatusIdx: index("sellerDocuments_seller_status_idx").on(table.sellerId, table.status) }));

export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  sellerId: int("sellerId").notNull().references(() => users.id, { onDelete: "restrict" }),
  categoryId: int("categoryId").references(() => categories.id, { onDelete: "set null" }),
  name: varchar("name", { length: 180 }).notNull(),
  game: varchar("game", { length: 120 }).notNull(),
  category: varchar("category", { length: 80 }).notNull(),
  rarity: varchar("rarity", { length: 80 }),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  description: text("description").notNull(),
  stock: int("stock").default(1).notNull(),
  coverUrl: text("coverUrl"),
  status: mysqlEnum("status", ["draft", "pending_review", "published", "hidden", "removed"]).default("draft").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  statusCreatedIdx: index("products_status_created_idx").on(table.status, table.createdAt),
  gameCategoryIdx: index("products_game_category_idx").on(table.game, table.category),
}));

export const productMedia = mysqlTable("productMedia", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull().references(() => products.id, { onDelete: "cascade" }),
  storageKey: text("storageKey").notNull(),
  mediaType: mysqlEnum("mediaType", ["image", "video"]).default("image").notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const favorites = mysqlTable("favorites", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  productId: int("productId").notNull().references(() => products.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ uniqueFavorite: uniqueIndex("favorites_user_product_unique").on(table.userId, table.productId) }));

export const carts = mysqlTable("carts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const cartItems = mysqlTable("cartItems", {
  id: int("id").autoincrement().primaryKey(),
  cartId: int("cartId").notNull().references(() => carts.id, { onDelete: "cascade" }),
  productId: int("productId").notNull().references(() => products.id, { onDelete: "restrict" }),
  quantity: int("quantity").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ uniqueCartProduct: uniqueIndex("cart_items_cart_product_unique").on(table.cartId, table.productId) }));

export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  buyerId: int("buyerId").notNull().references(() => users.id, { onDelete: "restrict" }),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  status: mysqlEnum("status", ["awaiting_payment", "paid", "awaiting_seller", "in_delivery", "awaiting_confirmation", "completed", "cancelled", "disputed", "refunded"]).default("awaiting_payment").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const orderItems = mysqlTable("orderItems", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: int("productId").notNull().references(() => products.id, { onDelete: "restrict" }),
  sellerId: int("sellerId").notNull().references(() => users.id, { onDelete: "restrict" }),
  quantity: int("quantity").default(1).notNull(),
  unitPrice: decimal("unitPrice", { precision: 10, scale: 2 }).notNull(),
});

export const posts = mysqlTable("posts", {
  id: int("id").autoincrement().primaryKey(),
  authorId: int("authorId").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  mediaUrl: text("mediaUrl"),
  mediaType: mysqlEnum("mediaType", ["image", "video"]).default("image"),
  sharedPostId: int("sharedPostId"),
  status: mysqlEnum("status", ["published", "under_review", "hidden", "removed"]).default("published").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ feedIdx: index("posts_status_created_idx").on(table.status, table.createdAt) }));

export const postLikes = mysqlTable("postLikes", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  postId: int("postId").notNull().references(() => posts.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ uniquePostLike: uniqueIndex("post_likes_user_post_unique").on(table.userId, table.postId) }));

export const postReactions = mysqlTable("postReactions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  postId: int("postId").notNull().references(() => posts.id, { onDelete: "cascade" }),
  reaction: mysqlEnum("reaction", ["like", "love", "haha", "wow", "sad", "angry", "gamer", "kobbi"]).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ uniquePostReaction: uniqueIndex("post_reactions_user_post_unique").on(table.userId, table.postId) }));

export const postShares = mysqlTable("postShares", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  postId: int("postId").notNull().references(() => posts.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ uniquePostShare: uniqueIndex("post_shares_user_post_unique").on(table.userId, table.postId) }));

export const savedPosts = mysqlTable("savedPosts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  postId: int("postId").notNull().references(() => posts.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ uniqueSavedPost: uniqueIndex("saved_posts_user_post_unique").on(table.userId, table.postId) }));

export const postComments = mysqlTable("postComments", {
  id: int("id").autoincrement().primaryKey(),
  postId: int("postId").notNull().references(() => posts.id, { onDelete: "cascade" }),
  parentCommentId: int("parentCommentId").references((): AnyMySqlColumn => postComments.id, { onDelete: "cascade" }),
  authorId: int("authorId").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  status: mysqlEnum("status", ["published", "hidden", "removed"]).default("published").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const commentLikes = mysqlTable("commentLikes", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  commentId: int("commentId").notNull().references(() => postComments.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ uniqueCommentLike: uniqueIndex("comment_likes_user_comment_unique").on(table.userId, table.commentId) }));

export const conversations = mysqlTable("conversations", {
  id: int("id").autoincrement().primaryKey(),
  userAId: int("userAId").notNull().references(() => users.id, { onDelete: "cascade" }),
  userBId: int("userBId").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ uniqueConversation: uniqueIndex("conversations_pair_unique").on(table.userAId, table.userBId) }));

export const userBlocks = mysqlTable("userBlocks", {
  id: int("id").autoincrement().primaryKey(),
  blockerId: int("blockerId").notNull().references(() => users.id, { onDelete: "cascade" }),
  blockedId: int("blockedId").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ uniqueBlock: uniqueIndex("user_blocks_pair_unique").on(table.blockerId, table.blockedId) }));

export const accountNotificationPreferences = mysqlTable("accountNotificationPreferences", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  accountNotifications: boolean("accountNotifications").default(true).notNull(),
  communityUpdates: boolean("communityUpdates").default(true).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ uniqueUserPreferences: uniqueIndex("account_notification_preferences_user_unique").on(table.userId) }));

export const messages = mysqlTable("messages", {
  id: int("id").autoincrement().primaryKey(),
  conversationId: int("conversationId").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  senderId: int("senderId").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  readAt: timestamp("readAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const followers = mysqlTable("followers", {
  id: int("id").autoincrement().primaryKey(),
  followerId: int("followerId").notNull().references(() => users.id, { onDelete: "cascade" }),
  followingId: int("followingId").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ uniqueFollow: uniqueIndex("followers_pair_unique").on(table.followerId, table.followingId) }));

export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: varchar("type", { length: 60 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  body: text("body"),
  readAt: timestamp("readAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ userReadIdx: index("notifications_user_read_idx").on(table.userId, table.readAt) }));

export const reports = mysqlTable("reports", {
  id: int("id").autoincrement().primaryKey(),
  reporterId: int("reporterId").notNull().references(() => users.id, { onDelete: "restrict" }),
  targetType: varchar("targetType", { length: 40 }).notNull(),
  targetId: int("targetId").notNull(),
  reason: varchar("reason", { length: 80 }).notNull(),
  details: text("details"),
  status: mysqlEnum("status", ["open", "under_review", "resolved", "dismissed"]).default("open").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const auditLogs = mysqlTable("auditLogs", {
  id: int("id").autoincrement().primaryKey(),
  actorId: int("actorId").references(() => users.id, { onDelete: "set null" }),
  action: varchar("action", { length: 80 }).notNull(),
  targetType: varchar("targetType", { length: 40 }),
  targetId: int("targetId"),
  reason: text("reason"),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Product = typeof products.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type SellerProfile = typeof sellerProfiles.$inferSelect;


export const profileNameChanges = mysqlTable("profileNameChanges", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  oldName: varchar("oldName", { length: 120 }).notNull(),
  newName: varchar("newName", { length: 120 }).notNull(),
  changedAt: timestamp("changedAt").defaultNow().notNull(),
  nextAllowedAt: timestamp("nextAllowedAt").notNull(),
}, table => ({ userIdx: index("profileNameChanges_user_idx").on(table.userId, table.changedAt) }));

export const sellerLevels = mysqlTable("sellerLevels", {
  id: int("id").autoincrement().primaryKey(),
  level: int("level").notNull().unique(),
  minXp: int("minXp").notNull(),
  title: varchar("title", { length: 80 }).notNull(),
  commissionPercent: decimal("commissionPercent", { precision: 5, scale: 2 }).notNull(),
  frameKey: varchar("frameKey", { length: 80 }).notNull(),
  active: boolean("active").default(true).notNull(),
});

export const sellerXpEvents = mysqlTable("sellerXpEvents", {
  id: int("id").autoincrement().primaryKey(),
  sellerId: int("sellerId").notNull().references(() => users.id, { onDelete: "cascade" }),
  eventType: varchar("eventType", { length: 60 }).notNull(),
  xp: int("xp").notNull(),
  referenceId: varchar("referenceId", { length: 120 }),
  idempotencyKey: varchar("idempotencyKey", { length: 180 }).notNull().unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ sellerIdx: index("sellerXpEvents_seller_idx").on(table.sellerId, table.createdAt) }));

export const sellerCommissionRates = mysqlTable("sellerCommissionRates", {
  id: int("id").autoincrement().primaryKey(),
  level: int("level").notNull().unique(),
  percent: decimal("percent", { precision: 5, scale: 2 }).notNull(),
  updatedBy: int("updatedBy").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const identityFrames = mysqlTable("identityFrames", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 80 }).notNull().unique(),
  name: varchar("name", { length: 100 }).notNull(),
  category: mysqlEnum("category", ["seller", "subscriber", "influencer", "special"]).notNull(),
  rarity: mysqlEnum("rarity", ["common", "rare", "epic", "legendary", "exclusive"]).default("common").notNull(),
  description: text("description").notNull(),
  cssToken: varchar("cssToken", { length: 80 }).notNull(),
  requiredLevel: int("requiredLevel"),
  requiredPlan: varchar("requiredPlan", { length: 40 }),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const userFrames = mysqlTable("userFrames", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  frameId: int("frameId").notNull().references(() => identityFrames.id, { onDelete: "restrict" }),
  source: varchar("source", { length: 50 }).notNull(),
  equipped: boolean("equipped").default(false).notNull(),
  unlockedAt: timestamp("unlockedAt").defaultNow().notNull(),
}, table => ({ uniqueUserFrame: uniqueIndex("userFrames_user_frame_unique").on(table.userId, table.frameId) }));

export const userBadges = mysqlTable("userBadges", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  badgeKey: varchar("badgeKey", { length: 80 }).notNull(),
  label: varchar("label", { length: 100 }).notNull(),
  category: mysqlEnum("category", ["verified", "seller", "influencer", "company", "subscriber", "special"]).notNull(),
  grantedBy: int("grantedBy").references(() => users.id, { onDelete: "set null" }),
  grantedAt: timestamp("grantedAt").defaultNow().notNull(),
  revokedAt: timestamp("revokedAt"),
}, table => ({ userBadgeIdx: index("userBadges_user_active_idx").on(table.userId, table.revokedAt), uniqueUserBadge: uniqueIndex("userBadges_user_badge_unique").on(table.userId, table.badgeKey) }));

export const influencers = mysqlTable("influencers", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  category: varchar("category", { length: 50 }).default("official").notNull(),
  status: mysqlEnum("status", ["active", "revoked"]).default("active").notNull(),
  grantedBy: int("grantedBy").references(() => users.id, { onDelete: "set null" }),
  grantedAt: timestamp("grantedAt").defaultNow().notNull(),
  revokedAt: timestamp("revokedAt"),
});

export const subscriptionPlans = mysqlTable("subscriptionPlans", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 40 }).notNull().unique(),
  name: varchar("name", { length: 80 }).notNull(),
  price: decimal("price", { precision: 8, scale: 2 }).notNull(),
  frameKey: varchar("frameKey", { length: 80 }).notNull(),
  discountPercent: decimal("discountPercent", { precision: 5, scale: 2 }).default("0").notNull(),
  active: boolean("active").default(true).notNull(),
});

export const subscriptions = mysqlTable("subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  planId: int("planId").notNull().references(() => subscriptionPlans.id, { onDelete: "restrict" }),
  status: mysqlEnum("status", ["active", "past_due", "cancelled", "expired"]).default("active").notNull(),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  renewsAt: timestamp("renewsAt").notNull(),
  endedAt: timestamp("endedAt"),
  providerSubscriptionId: varchar("providerSubscriptionId", { length: 180 }),
}, table => ({ userStatusIdx: index("subscriptions_user_status_idx").on(table.userId, table.status) }));

export const kobbiCoinWallets = mysqlTable("kobbiCoinWallets", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  balance: int("balance").default(0).notNull(),
  eligibleCents: int("eligibleCents").default(0).notNull(),
  totalEarned: int("totalEarned").default(0).notNull(),
  totalUsed: int("totalUsed").default(0).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const kobbiCoinTransactions = mysqlTable("kobbiCoinTransactions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: mysqlEnum("type", ["earn", "redeem", "reversal", "expire", "adjustment"]).notNull(),
  coins: int("coins").notNull(),
  eligibleCents: int("eligibleCents").default(0).notNull(),
  orderId: int("orderId").references(() => orders.id, { onDelete: "set null" }),
  redemptionId: int("redemptionId"),
  idempotencyKey: varchar("idempotencyKey", { length: 180 }).notNull().unique(),
  status: mysqlEnum("status", ["pending", "posted", "reversed"]).default("posted").notNull(),
  metadata: text("metadata"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ userCoinIdx: index("kobbiCoinTransactions_user_created_idx").on(table.userId, table.createdAt) }));

export const rewardProducts = mysqlTable("rewardProducts", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  description: text("description").notNull(),
  coinCost: int("coinCost").notNull(),
  stock: int("stock").default(0).notNull(),
  coverUrl: text("coverUrl"),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const kobbiCoinRedemptions = mysqlTable("kobbiCoinRedemptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "restrict" }),
  rewardProductId: int("rewardProductId").notNull().references(() => rewardProducts.id, { onDelete: "restrict" }),
  coins: int("coins").notNull(),
  status: mysqlEnum("status", ["pending", "fulfilled", "cancelled"]).default("pending").notNull(),
  idempotencyKey: varchar("idempotencyKey", { length: 180 }).notNull().unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
