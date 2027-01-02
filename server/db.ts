import { and, asc, desc, eq, gt, gte, isNull, like, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  accountActionTokens,
  auditLogs,
  accountNotificationPreferences,
  categories,
  carts,
  cartItems,
  commentLikes,
  conversations,
  favorites,
  identityFrames,
  influencers,
  kobbiCoinRedemptions,
  kobbiCoinTransactions,
  kobbiCoinWallets,
  orders,
  orderItems,
  postLikes,
  postReactions,
  postShares,
  postComments,
  posts,
  profileNameChanges,
  profiles,
  products,
  rewardProducts,
  reports,
  followers,
  sellerLevels,
  sellerXpEvents,
  sellerProfiles,
  savedPosts,
  messages,
  notifications,
  subscriptionPlans,
  subscriptions,
  userBadges,
  userBlocks,
  userFrames,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";
import { calculateKobbiCoinAward, getSellerLevel } from "./identityRules";
import { storagePut } from "./storage";

let _db: ReturnType<typeof drizzle> | null = null;

export const PROFILE_ICONS = [
  { key: "kobbi", name: "XOUD PLAY clássico", rarity: "common", cssToken: "icon-kobbi" },
  { key: "kobbi-neon", name: "XOUD PLAY Neon", rarity: "rare", cssToken: "icon-kobbi-neon" },
  { key: "kobbi-royal", name: "XOUD PLAY Royal", rarity: "epic", cssToken: "icon-kobbi-royal" },
  { key: "kobbi-legend", name: "XOUD PLAY Legend", rarity: "legendary", cssToken: "icon-kobbi-legend" },
  { key: "kobbi-official", name: "XOUD PLAY Official", rarity: "exclusive", cssToken: "icon-kobbi-official" },
] as const;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  const persisted = await db.select({ id: users.id, name: users.name }).from(users).where(eq(users.openId, user.openId)).limit(1);
  if (persisted[0]) await ensureProfileForUser(persisted[0].id, persisted[0].name);
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getLocalUserByEmail(email: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco local indisponível.");
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result[0];
}

export async function createLocalUser(input: { openId: string; name: string; email: string; passwordHash: string; birthDate: Date; guardianEmail: string | null }) {
  const db = await getDb();
  if (!db) throw new Error("Banco local indisponível.");
  const inserted = await db.insert(users).values({
    openId: input.openId,
    name: input.name,
    email: input.email,
    passwordHash: input.passwordHash,
    loginMethod: "local",
    role: "user",
    accountStatus: "pending_confirmation",
    birthDate: input.birthDate,
    guardianEmail: input.guardianEmail,
  });
  const userId = Number((inserted as any)[0]?.insertId);
  if (!Number.isInteger(userId) || userId < 1) throw new Error("Não foi possível criar a conta local.");
  await ensureProfileForUser(userId, input.name);
  const persisted = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return persisted[0];
}

export async function touchLocalUserSignIn(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco local indisponível.");
  await db.update(users).set({ lastSignedIn: new Date() }).where(eq(users.id, userId));
}

export async function createAccountActionToken(input: { userId: number; purpose: "email_verification" | "guardian_consent" | "password_reset"; recipientEmail: string; tokenHash: string; expiresAt: Date }) {
  const db = await getDb();
  if (!db) throw new Error("Banco local indisponível.");
  await db.insert(accountActionTokens).values(input);
}

export async function getValidAccountActionToken(tokenHash: string, purpose: "email_verification" | "guardian_consent" | "password_reset") {
  const db = await getDb();
  if (!db) throw new Error("Banco local indisponível.");
  const rows = await db.select().from(accountActionTokens).where(and(
    eq(accountActionTokens.tokenHash, tokenHash),
    eq(accountActionTokens.purpose, purpose),
    isNull(accountActionTokens.usedAt),
    gt(accountActionTokens.expiresAt, new Date()),
  )).limit(1);
  return rows[0];
}

export async function consumeAccountActionToken(tokenId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco local indisponível.");
  await db.update(accountActionTokens).set({ usedAt: new Date() }).where(and(eq(accountActionTokens.id, tokenId), isNull(accountActionTokens.usedAt)));
}

export async function confirmLocalUserEmail(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco local indisponível.");
  const rows = await db.select({ guardianEmail: users.guardianEmail, parentalConsentAt: users.parentalConsentAt }).from(users).where(eq(users.id, userId)).limit(1);
  if (!rows[0]) throw new Error("Conta não encontrada.");
  const ready = !rows[0].guardianEmail || Boolean(rows[0].parentalConsentAt);
  const emailVerifiedAt = new Date();
  await db.update(users).set({ emailVerifiedAt, accountStatus: ready ? "active" : "pending_confirmation" }).where(eq(users.id, userId));
  return { accountReady: ready };
}

export async function confirmLocalGuardianConsent(userId: number, recipientEmail: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco local indisponível.");
  const rows = await db.select({ guardianEmail: users.guardianEmail, emailVerifiedAt: users.emailVerifiedAt }).from(users).where(eq(users.id, userId)).limit(1);
  if (!rows[0] || rows[0].guardianEmail !== recipientEmail) return { accountReady: false, matched: false };
  const ready = Boolean(rows[0].emailVerifiedAt);
  await db.update(users).set({ parentalConsentAt: new Date(), accountStatus: ready ? "active" : "pending_confirmation" }).where(eq(users.id, userId));
  return { accountReady: ready, matched: true };
}

export async function resetLocalUserPassword(userId: number, passwordHash: string) {
  const db = await getDb();
  if (!db) throw new Error("Banco local indisponível.");
  await db.update(users).set({ passwordHash, authVersion: sql`${users.authVersion} + 1`, lastSignedIn: new Date() }).where(eq(users.id, userId));
}

async function ensureProfileForUser(userId: number, displayName?: string | null) {
  const db = await getDb();
  if (!db) return;
  const current = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.userId, userId)).limit(1);
  if (current[0]) return;
  const base = (displayName ?? "kobbi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20) || "kobbi";
  let username = `${base}${userId}`.slice(0, 32);
  const duplicate = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.username, username)).limit(1);
  if (duplicate[0]) username = `kobbiplayer${userId}`.slice(0, 32);
  await db.insert(profiles).values({ userId, username, displayName: displayName ?? "Membro XOUD PLAY", bio: "Descobrindo meu próximo universo gamer." });
}

export async function getProfileByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return result[0];
}

export async function listCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).orderBy(categories.name);
}

export async function listProducts(input: { search?: string; game?: string; category?: string; sellerId?: number; limit: number; offset: number }) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [eq(products.status, "published"), eq(sellerProfiles.isVerified, true)];
  if (input.search) {
    const term = `%${input.search}%`;
    conditions.push(or(like(products.name, term), like(products.game, term), like(products.description, term))!);
  }
  if (input.game) conditions.push(eq(products.game, input.game));
  if (input.category) conditions.push(eq(products.category, input.category));
  if (input.sellerId) conditions.push(eq(products.sellerId, input.sellerId));

  return db
    .select({
      id: products.id,
      name: products.name,
      game: products.game,
      category: products.category,
      rarity: products.rarity,
      price: products.price,
      description: products.description,
      stock: products.stock,
      coverUrl: products.coverUrl,
      createdAt: products.createdAt,
      sellerId: products.sellerId,
      sellerName: users.name,
      sellerVerified: sellerProfiles.isVerified,
      username: profiles.username,
    })
    .from(products)
    .leftJoin(users, eq(products.sellerId, users.id))
    .leftJoin(profiles, eq(products.sellerId, profiles.userId))
    .leftJoin(sellerProfiles, eq(products.sellerId, sellerProfiles.userId))
    .where(and(...conditions))
    .orderBy(desc(products.createdAt))
    .limit(input.limit)
    .offset(input.offset);
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select({
      id: products.id,
      name: products.name,
      game: products.game,
      category: products.category,
      rarity: products.rarity,
      price: products.price,
      description: products.description,
      stock: products.stock,
      coverUrl: products.coverUrl,
      status: products.status,
      createdAt: products.createdAt,
      sellerId: products.sellerId,
      sellerName: users.name,
      sellerVerified: sellerProfiles.isVerified,
      username: profiles.username,
    })
    .from(products)
    .leftJoin(users, eq(products.sellerId, users.id))
    .leftJoin(profiles, eq(products.sellerId, profiles.userId))
    .leftJoin(sellerProfiles, eq(products.sellerId, sellerProfiles.userId))
    .where(and(eq(products.id, id), eq(products.status, "published"), eq(sellerProfiles.isVerified, true), eq(sellerProfiles.verificationStatus, "approved"), eq(sellerProfiles.accountStatus, "active")))
    .limit(1);
  return result[0];
}

export async function getSellerProfileByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(sellerProfiles).where(eq(sellerProfiles.userId, userId)).limit(1);
  return result[0];
}

export async function applySeller(input: { userId: number; legalName: string; birthDate: Date; cpfLast4: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(sellerProfiles).values({
    userId: input.userId,
    legalName: input.legalName,
    birthDate: input.birthDate,
    cpfLast4: input.cpfLast4,
    verificationStatus: "pending",
    accountStatus: "active",
    isVerified: false,
  }).onDuplicateKeyUpdate({
    set: {
      legalName: input.legalName,
      birthDate: input.birthDate,
      cpfLast4: input.cpfLast4,
      verificationStatus: "pending",
      isVerified: false,
    },
  });
  await db.update(users).set({ role: "seller_pending" }).where(eq(users.id, input.userId));
  return getSellerProfileByUserId(input.userId);
}

export async function createProduct(input: {
  sellerId: number;
  name: string;
  game: string;
  category: string;
  rarity?: string;
  price: string;
  description: string;
  stock: number;
  coverUrl?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(products).values({
    sellerId: input.sellerId,
    name: input.name,
    game: input.game,
    category: input.category,
    rarity: input.rarity,
    price: input.price,
    description: input.description,
    stock: input.stock,
    coverUrl: input.coverUrl,
    status: "pending_review",
  });
  return { id: Number(result[0].insertId), status: "pending_review" as const };
}

export async function listPosts(limit: number, offset: number, viewerId?: number, followingOnly = false) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: posts.id,
      body: posts.body,
      mediaUrl: posts.mediaUrl,
      mediaType: posts.mediaType,
      sharedPostId: posts.sharedPostId,
      createdAt: posts.createdAt,
      authorId: posts.authorId,
      authorName: users.name,
      username: profiles.username,
      avatarUrl: profiles.avatarUrl,
      sellerVerified: sellerProfiles.isVerified,
      likeCount: sql<number>`(select count(*) from postLikes where postLikes.postId = ${posts.id})`,
      likedByViewer: viewerId ? sql<boolean>`exists (select 1 from postLikes viewerLike where viewerLike.postId = ${posts.id} and viewerLike.userId = ${viewerId})` : sql<boolean>`false`,
    })
    .from(posts)
    .leftJoin(users, eq(posts.authorId, users.id))
    .leftJoin(profiles, eq(posts.authorId, profiles.userId))
    .leftJoin(sellerProfiles, eq(posts.authorId, sellerProfiles.userId))
    .where(followingOnly && viewerId ? sql`${posts.status} = 'published' and exists (select 1 from followers feedFollow where feedFollow.followerId = ${viewerId} and feedFollow.followingId = ${posts.authorId})` : eq(posts.status, "published"))
    .orderBy(desc(posts.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function createPost(input: { authorId: number; body: string; mediaUrl?: string; mediaType?: "image" | "video"; sharedPostId?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const body = input.body.trim() || "Compartilhou uma mídia com a comunidade XOUD PLAY.";
  const result = await db.insert(posts).values({ authorId: input.authorId, body, mediaUrl: input.mediaUrl, mediaType: input.mediaType ?? "image", sharedPostId: input.sharedPostId, status: "published" });
  return { id: Number(result[0].insertId) };
}

export async function createRepost(input: { authorId: number; postId: number; caption?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const source = await db.select({ id: posts.id, body: posts.body, mediaUrl: posts.mediaUrl, mediaType: posts.mediaType, status: posts.status }).from(posts).where(eq(posts.id, input.postId)).limit(1);
  if (!source[0] || source[0].status !== "published") throw new Error("Esta publicação não está disponível para compartilhamento.");
  const result = await db.insert(posts).values({ authorId: input.authorId, body: input.caption?.trim() || "Compartilhou uma publicação da comunidade XOUD PLAY.", mediaUrl: source[0].mediaUrl, mediaType: source[0].mediaType ?? "image", sharedPostId: source[0].id, status: "published" });
  const owner = await db.select({ authorId: posts.authorId }).from(posts).where(eq(posts.id, input.postId)).limit(1);
  if (owner[0] && owner[0].authorId !== input.authorId) await createNotification(db, { userId: owner[0].authorId, type: "share", title: "Sua publicação foi compartilhada", body: "Alguém compartilhou sua publicação no próprio perfil." });
  return { id: Number(result[0].insertId) };
}

export async function listProfilePosts(userId: number, limit = 30) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: posts.id, body: posts.body, mediaUrl: posts.mediaUrl, mediaType: posts.mediaType, sharedPostId: posts.sharedPostId, createdAt: posts.createdAt, likeCount: sql<number>`(select count(*) from postLikes where postLikes.postId = ${posts.id})` }).from(posts).where(and(eq(posts.authorId, userId), eq(posts.status, "published"))).orderBy(desc(posts.createdAt)).limit(limit);
}

export async function uploadPostMedia(input: { userId: number; dataBase64: string; contentType: string }) {
  const allowed = new Set(["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"]);
  if (!allowed.has(input.contentType)) throw new Error("Formato de mídia não suportado.");
  const bytes = Buffer.from(input.dataBase64.replace(/^data:[^;]+;base64,/, ""), "base64");
  if (!bytes.byteLength) throw new Error("A mídia enviada está vazia ou inválida.");
  const maxBytes = input.contentType.startsWith("video/") ? 30 * 1024 * 1024 : 8 * 1024 * 1024;
  if (bytes.byteLength > maxBytes) throw new Error(`A mídia ultrapassa o limite de ${input.contentType.startsWith("video/") ? "30 MB" : "8 MB"}.`);
  const extension = input.contentType.split("/")[1].replace("jpeg", "jpg");
  return storagePut(`users/${input.userId}/posts/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`, bytes, input.contentType);
}

export async function togglePostLike(userId: number, postId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const existing = await db.select().from(postLikes).where(and(eq(postLikes.userId, userId), eq(postLikes.postId, postId))).limit(1);
  if (existing[0]) {
    await db.delete(postLikes).where(eq(postLikes.id, existing[0].id));
    return { liked: false };
  }
  await db.insert(postLikes).values({ userId, postId });
  await notifyPostOwner(db, postId, userId, "like", "Nova curtida", "Alguém curtiu sua publicação.");
  return { liked: true };
}

export async function togglePostReaction(userId: number, postId: number, reaction: "like" | "love" | "haha" | "wow" | "sad" | "angry" | "gamer" | "kobbi") {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const existing = await db.select().from(postReactions).where(and(eq(postReactions.userId, userId), eq(postReactions.postId, postId))).limit(1);
  if (existing[0]?.reaction === reaction) { await db.delete(postReactions).where(eq(postReactions.id, existing[0].id)); return { reaction: null } as const; }
  if (existing[0]) { await db.update(postReactions).set({ reaction }).where(eq(postReactions.id, existing[0].id)); await notifyPostOwner(db, postId, userId, "reaction", "Nova reação", `Alguém reagiu ${reaction} à sua publicação.`); return { reaction } as const; }
  await db.insert(postReactions).values({ userId, postId, reaction });
  await notifyPostOwner(db, postId, userId, "reaction", "Nova reação", `Alguém reagiu ${reaction} à sua publicação.`);
  return { reaction } as const;
}

async function notifyPostOwner(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, postId: number, actorId: number, type: string, title: string, body: string) {
  const owner = await db.select({ authorId: posts.authorId }).from(posts).where(eq(posts.id, postId)).limit(1);
  if (owner[0] && owner[0].authorId !== actorId) await createNotification(db, { userId: owner[0].authorId, type, title, body });
}

async function createNotification(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, input: { userId: number; type: string; title: string; body: string }) {
  const [prefs] = await db.select({ accountNotifications: accountNotificationPreferences.accountNotifications, communityUpdates: accountNotificationPreferences.communityUpdates }).from(accountNotificationPreferences).where(eq(accountNotificationPreferences.userId, input.userId)).limit(1);
  const allowed = input.type === "message" ? prefs?.accountNotifications !== false : prefs?.communityUpdates !== false;
  if (allowed) await db.insert(notifications).values(input);
}

export async function createPostComment(input: { userId: number; postId: number; body: string; parentCommentId?: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const body = input.body.trim();
  if (!body) throw new Error("O comentário não pode ficar vazio.");
  if (input.parentCommentId) {
    const parent = await db.select({ id: postComments.id, postId: postComments.postId, authorId: postComments.authorId })
      .from(postComments)
      .where(and(eq(postComments.id, input.parentCommentId), eq(postComments.postId, input.postId), eq(postComments.status, "published")))
      .limit(1);
    if (!parent[0]) throw new Error("O comentário respondido não está disponível.");
  }
  const result = await db.insert(postComments).values({ authorId: input.userId, postId: input.postId, parentCommentId: input.parentCommentId ?? null, body, status: "published" });
  const owner = await db.select({ authorId: posts.authorId }).from(posts).where(eq(posts.id, input.postId)).limit(1);
  if (owner[0] && owner[0].authorId !== input.userId) await createNotification(db, { userId: owner[0].authorId, type: "comment", title: input.parentCommentId ? "Nova resposta na sua publicação" : "Novo comentário", body: input.parentCommentId ? "Alguém respondeu a um comentário da sua publicação." : "Alguém comentou na sua publicação." });
  return { id: Number(result[0].insertId) };
}

export async function listPostComments(postId: number, viewerId?: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: postComments.id,
    parentCommentId: postComments.parentCommentId,
    body: postComments.body,
    createdAt: postComments.createdAt,
    authorId: postComments.authorId,
    authorName: users.name,
    username: profiles.username,
    avatarUrl: profiles.avatarUrl,
    likeCount: sql<number>`(select count(*) from commentLikes where commentLikes.commentId = ${postComments.id})`,
    likedByViewer: viewerId ? sql<boolean>`exists(select 1 from commentLikes where commentLikes.commentId = ${postComments.id} and commentLikes.userId = ${viewerId})` : sql<boolean>`false`,
  }).from(postComments).leftJoin(users, eq(postComments.authorId, users.id)).leftJoin(profiles, eq(postComments.authorId, profiles.userId)).where(and(eq(postComments.postId, postId), eq(postComments.status, "published"))).orderBy(asc(postComments.createdAt));
}

export async function toggleCommentLike(userId: number, commentId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const comment = await db.select({ id: postComments.id, authorId: postComments.authorId }).from(postComments).where(and(eq(postComments.id, commentId), eq(postComments.status, "published"))).limit(1);
  if (!comment[0]) throw new Error("Comentário não encontrado.");
  const existing = await db.select().from(commentLikes).where(and(eq(commentLikes.userId, userId), eq(commentLikes.commentId, commentId))).limit(1);
  if (existing[0]) { await db.delete(commentLikes).where(eq(commentLikes.id, existing[0].id)); return { liked: false } as const; }
  await db.insert(commentLikes).values({ userId, commentId });
  if (comment[0].authorId !== userId) await createNotification(db, { userId: comment[0].authorId, type: "comment_like", title: "Curtiram seu comentário", body: "Alguém curtiu seu comentário." });
  return { liked: true } as const;
}

export async function toggleSavedPost(userId: number, postId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const existing = await db.select().from(savedPosts).where(and(eq(savedPosts.userId, userId), eq(savedPosts.postId, postId))).limit(1);
  if (existing[0]) { await db.delete(savedPosts).where(eq(savedPosts.id, existing[0].id)); return { saved: false } as const; }
  await db.insert(savedPosts).values({ userId, postId }); return { saved: true } as const;
}

export async function sharePost(userId: number, postId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const existing = await db.select().from(postShares).where(and(eq(postShares.userId, userId), eq(postShares.postId, postId))).limit(1);
  if (!existing[0]) await db.insert(postShares).values({ userId, postId });
  const owner = await db.select({ authorId: posts.authorId }).from(posts).where(eq(posts.id, postId)).limit(1);
  if (owner[0] && owner[0].authorId !== userId) await createNotification(db, { userId: owner[0].authorId, type: "share", title: "Sua publicação foi compartilhada", body: "Alguém compartilhou sua publicação." });
  return { shared: true } as const;
}

export async function getNotifications(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(100);
}

export async function markAllNotificationsRead(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, userId), sql`${notifications.readAt} is null`));
  return { success: true } as const;
}

export async function canMessage(viewerId: number, targetId: number) {
  const db = await getDb();
  if (!db) return false;
  if (viewerId === targetId) return false;
  const mutual = await db.select({ id: followers.id }).from(followers).where(sql`(${followers.followerId} = ${viewerId} and ${followers.followingId} = ${targetId}) or (${followers.followerId} = ${targetId} and ${followers.followingId} = ${viewerId})`);
  if (mutual.length === 2) return true;
  const [authorizedSeller] = await db.select({ id: sellerProfiles.id }).from(sellerProfiles)
    .where(and(eq(sellerProfiles.userId, targetId), eq(sellerProfiles.isVerified, true), eq(sellerProfiles.verificationStatus, "approved"), eq(sellerProfiles.accountStatus, "active"))).limit(1);
  return Boolean(authorizedSeller);
}

export async function sendMessage(input: { senderId: number; recipientId: number; body: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (input.senderId === input.recipientId) throw new Error("Você não pode enviar mensagens para si mesmo.");
  const blocked = await db.select({ id: userBlocks.id }).from(userBlocks).where(or(and(eq(userBlocks.blockerId, input.senderId), eq(userBlocks.blockedId, input.recipientId)), and(eq(userBlocks.blockerId, input.recipientId), eq(userBlocks.blockedId, input.senderId)))).limit(1);
  if (blocked[0]) throw new Error("Esta conversa está indisponível por uma configuração de bloqueio.");
  if (!(await canMessage(input.senderId, input.recipientId))) throw new Error("Mensagens privadas só ficam disponíveis quando o follow é mútuo.");
  const [first, second] = input.senderId < input.recipientId ? [input.senderId, input.recipientId] : [input.recipientId, input.senderId];
  let conversation = await db.select().from(conversations).where(and(eq(conversations.userAId, first), eq(conversations.userBId, second))).limit(1);
  let conversationId = conversation[0]?.id;
  if (!conversationId) { const result = await db.insert(conversations).values({ userAId: first, userBId: second }); conversationId = Number(result[0].insertId); }
  const result = await db.insert(messages).values({ conversationId, senderId: input.senderId, body: input.body.trim() });
  await createNotification(db, { userId: input.recipientId, type: "message", title: "Nova mensagem", body: "Você recebeu uma nova mensagem." });
  return { id: Number(result[0].insertId), conversationId };
}

export async function listConversations(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select().from(conversations).where(or(eq(conversations.userAId, userId), eq(conversations.userBId, userId))).orderBy(desc(conversations.createdAt));
  return Promise.all(rows.map(async conversation => {
    const recipientId = conversation.userAId === userId ? conversation.userBId : conversation.userAId;
    const recipient = await db.select({ id: users.id, name: users.name, username: profiles.username, avatarUrl: profiles.avatarUrl }).from(users).leftJoin(profiles, eq(users.id, profiles.userId)).where(eq(users.id, recipientId)).limit(1);
    const [latest] = await db.select({ body: messages.body, senderId: messages.senderId, createdAt: messages.createdAt }).from(messages).where(eq(messages.conversationId, conversation.id)).orderBy(desc(messages.createdAt)).limit(1);
    const [unread] = await db.select({ count: sql<number>`count(*)` }).from(messages).where(and(eq(messages.conversationId, conversation.id), sql`${messages.senderId} <> ${userId}`, isNull(messages.readAt)));
    const blockedRows = await db.select({ id: userBlocks.id, blockerId: userBlocks.blockerId }).from(userBlocks).where(or(and(eq(userBlocks.blockerId, userId), eq(userBlocks.blockedId, recipientId)), and(eq(userBlocks.blockerId, recipientId), eq(userBlocks.blockedId, userId)))).limit(1);
    return { id: conversation.id, recipient: recipient[0] ?? { id: recipientId, name: "Membro XOUD PLAY", username: null, avatarUrl: null }, latest: latest ?? null, unreadCount: Number(unread?.count ?? 0), blockedByMe: blockedRows.some(row => row.blockerId === userId), blockedByThem: blockedRows.some(row => row.blockerId === recipientId) };
  }));
}

export async function listConversationMessages(userId: number, conversationId: number) {
  const db = await getDb();
  if (!db) return { messages: [], blocked: false, blockedByMe: false };
  const allowed = await db.select({ id: conversations.id }).from(conversations).where(and(eq(conversations.id, conversationId), or(eq(conversations.userAId, userId), eq(conversations.userBId, userId)))).limit(1);
  if (!allowed[0]) throw new Error("Conversa não encontrada.");
  await db.update(messages).set({ readAt: new Date() }).where(and(eq(messages.conversationId, conversationId), sql`${messages.senderId} <> ${userId}`));
  const recipientId = allowed[0] && (await db.select({ userAId: conversations.userAId, userBId: conversations.userBId }).from(conversations).where(eq(conversations.id, conversationId)).limit(1))[0];
  const otherUserId = recipientId ? (recipientId.userAId === userId ? recipientId.userBId : recipientId.userAId) : 0;
  const blocked = await db.select({ id: userBlocks.id }).from(userBlocks).where(or(and(eq(userBlocks.blockerId, userId), eq(userBlocks.blockedId, otherUserId)), and(eq(userBlocks.blockerId, otherUserId), eq(userBlocks.blockedId, userId)))).limit(1);
  return { messages: await db.select({ id: messages.id, senderId: messages.senderId, body: messages.body, readAt: messages.readAt, createdAt: messages.createdAt }).from(messages).where(eq(messages.conversationId, conversationId)).orderBy(asc(messages.createdAt)), blocked: Boolean(blocked[0]), blockedByMe: blocked[0]?.id ? Boolean((await db.select({ id: userBlocks.id }).from(userBlocks).where(and(eq(userBlocks.blockerId, userId), eq(userBlocks.blockedId, otherUserId))).limit(1))[0]) : false };
}

export async function blockUser(blockerId: number, blockedId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (blockerId === blockedId) throw new Error("Você não pode bloquear sua própria conta.");
  await db.insert(userBlocks).values({ blockerId, blockedId }).onDuplicateKeyUpdate({ set: { blockerId } });
  return { blocked: true };
}

export async function unblockUser(blockerId: number, blockedId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.delete(userBlocks).where(and(eq(userBlocks.blockerId, blockerId), eq(userBlocks.blockedId, blockedId)));
  return { blocked: false };
}

export async function reportUser(reporterId: number, reportedUserId: number, reason: string, details?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (reporterId === reportedUserId) throw new Error("Você não pode denunciar sua própria conta.");
  const [target] = await db.select({ id: users.id }).from(users).where(eq(users.id, reportedUserId)).limit(1);
  if (!target) throw new Error("Conta não encontrada.");
  const result = await db.insert(reports).values({ reporterId, targetType: "user", targetId: reportedUserId, reason, details: details?.trim() || null });
  return { id: Number(result[0].insertId), submitted: true };
}

export async function getAccountNotificationPreferences(userId: number) {
  const db = await getDb();
  if (!db) return { accountNotifications: true, communityUpdates: true };
  const [row] = await db.select({ accountNotifications: accountNotificationPreferences.accountNotifications, communityUpdates: accountNotificationPreferences.communityUpdates }).from(accountNotificationPreferences).where(eq(accountNotificationPreferences.userId, userId)).limit(1);
  return row ?? { accountNotifications: true, communityUpdates: true };
}

export async function updateAccountNotificationPreferences(userId: number, input: { accountNotifications: boolean; communityUpdates: boolean }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(accountNotificationPreferences).values({ userId, ...input }).onDuplicateKeyUpdate({ set: input });
  return { success: true } as const;
}

export async function toggleFavorite(userId: number, productId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const existing = await db.select().from(favorites).where(and(eq(favorites.userId, userId), eq(favorites.productId, productId))).limit(1);
  if (existing[0]) {
    await db.delete(favorites).where(eq(favorites.id, existing[0].id));
    return { saved: false };
  }
  await db.insert(favorites).values({ userId, productId });
  return { saved: true };
}

export async function getShoppingCart(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(carts).values({ userId }).onDuplicateKeyUpdate({ set: { userId } });
  return db.select({
    cartItemId: cartItems.id, productId: products.id, quantity: cartItems.quantity,
    name: products.name, game: products.game, category: products.category,
    price: products.price, stock: products.stock, coverUrl: products.coverUrl,
    sellerId: products.sellerId, sellerName: users.name, sellerVerified: sellerProfiles.isVerified,
    username: profiles.username,
  }).from(cartItems)
    .innerJoin(carts, eq(cartItems.cartId, carts.id))
    .innerJoin(products, eq(cartItems.productId, products.id))
    .leftJoin(users, eq(products.sellerId, users.id))
    .leftJoin(sellerProfiles, eq(products.sellerId, sellerProfiles.userId))
    .leftJoin(profiles, eq(products.sellerId, profiles.userId))
    .where(and(eq(carts.userId, userId), eq(products.status, "published"), eq(sellerProfiles.isVerified, true), eq(sellerProfiles.verificationStatus, "approved"), eq(sellerProfiles.accountStatus, "active")))
    .orderBy(desc(cartItems.createdAt));
}

export async function addShoppingCartItem(input: { userId: number; productId: number; quantity: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async tx => {
    const [product] = await tx.select({ id: products.id, sellerId: products.sellerId, stock: products.stock, status: products.status, verified: sellerProfiles.isVerified, verificationStatus: sellerProfiles.verificationStatus, accountStatus: sellerProfiles.accountStatus })
      .from(products).leftJoin(sellerProfiles, eq(products.sellerId, sellerProfiles.userId))
      .where(eq(products.id, input.productId)).limit(1);
    if (!product || product.status !== "published") throw new Error("Este anúncio não está disponível.");
    if (product.sellerId === input.userId) throw new Error("Você não pode comprar seu próprio anúncio.");
    if (!product.verified || product.verificationStatus !== "approved" || product.accountStatus !== "active") throw new Error("Apenas vendedores autorizados podem vender no marketplace.");
    if (product.stock < 1) throw new Error("Este produto está sem estoque.");
    await tx.insert(carts).values({ userId: input.userId }).onDuplicateKeyUpdate({ set: { userId: input.userId } });
    const [cart] = await tx.select().from(carts).where(eq(carts.userId, input.userId)).limit(1);
    if (!cart) throw new Error("Não foi possível abrir seu carrinho.");
    const [existing] = await tx.select().from(cartItems).where(and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, input.productId))).limit(1);
    const nextQuantity = (existing?.quantity ?? 0) + input.quantity;
    if (nextQuantity > product.stock) throw new Error("A quantidade solicitada excede o estoque disponível.");
    if (existing) await tx.update(cartItems).set({ quantity: nextQuantity }).where(eq(cartItems.id, existing.id));
    else await tx.insert(cartItems).values({ cartId: cart.id, productId: input.productId, quantity: input.quantity });
    return { success: true, quantity: nextQuantity };
  });
}

export async function removeShoppingCartItem(input: { userId: number; cartItemId: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [item] = await db.select({ id: cartItems.id }).from(cartItems).innerJoin(carts, eq(cartItems.cartId, carts.id))
    .where(and(eq(cartItems.id, input.cartItemId), eq(carts.userId, input.userId))).limit(1);
  if (!item) throw new Error("Item não encontrado no seu carrinho.");
  await db.delete(cartItems).where(eq(cartItems.id, item.id));
  return { success: true };
}

export async function updateShoppingCartItem(input: { userId: number; cartItemId: number; quantity: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [item] = await db.select({ id: cartItems.id, stock: products.stock, status: products.status })
    .from(cartItems).innerJoin(carts, eq(cartItems.cartId, carts.id)).innerJoin(products, eq(cartItems.productId, products.id))
    .where(and(eq(cartItems.id, input.cartItemId), eq(carts.userId, input.userId))).limit(1);
  if (!item || item.status !== "published") throw new Error("Este item não está disponível.");
  if (input.quantity > item.stock) throw new Error("A quantidade solicitada excede o estoque disponível.");
  await db.update(cartItems).set({ quantity: input.quantity }).where(eq(cartItems.id, item.id));
  return { success: true };
}

export async function getSellerStats(userId: number) {
  const db = await getDb();
  if (!db) return { products: 0, pendingProducts: 0, sales: 0, revenue: "0.00" };
  const active = await db.select({ count: sql<number>`count(*)` }).from(products).where(and(eq(products.sellerId, userId), eq(products.status, "published")));
  const pending = await db.select({ count: sql<number>`count(*)` }).from(products).where(and(eq(products.sellerId, userId), eq(products.status, "pending_review")));
  return { products: Number(active[0]?.count ?? 0), pendingProducts: Number(pending[0]?.count ?? 0), sales: 0, revenue: "0.00" };
}

export async function getAdminStats() {
  const db = await getDb();
  if (!db) return { users: 0, sellersPending: 0, productsReview: 0, reportsOpen: 0 };
  const userCount = await db.select({ count: sql<number>`count(*)` }).from(users);
  const sellerCount = await db.select({ count: sql<number>`count(*)` }).from(sellerProfiles).where(eq(sellerProfiles.verificationStatus, "under_review"));
  const productCount = await db.select({ count: sql<number>`count(*)` }).from(products).where(eq(products.status, "pending_review"));
  const reportCount = await db.select({ count: sql<number>`count(*)` }).from(reports).where(or(eq(reports.status, "open"), eq(reports.status, "under_review")));
  return { users: Number(userCount[0]?.count ?? 0), sellersPending: Number(sellerCount[0]?.count ?? 0), productsReview: Number(productCount[0]?.count ?? 0), reportsOpen: Number(reportCount[0]?.count ?? 0) };
}

export async function getAdminReports() {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: reports.id, reporterId: reports.reporterId, reporterName: users.name, targetType: reports.targetType, targetId: reports.targetId, reason: reports.reason, details: reports.details, status: reports.status, createdAt: reports.createdAt })
    .from(reports).innerJoin(users, eq(reports.reporterId, users.id))
    .where(or(eq(reports.status, "open"), eq(reports.status, "under_review")))
    .orderBy(asc(reports.createdAt)).limit(100);
}

export async function reviewReport(input: { actorId: number; reportId: number; status: "under_review" | "resolved" | "dismissed"; reason?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const [report] = await db.select({ id: reports.id, status: reports.status }).from(reports).where(eq(reports.id, input.reportId)).limit(1);
  if (!report) throw new Error("Denúncia não encontrada.");
  if (report.status === "resolved" || report.status === "dismissed") throw new Error("Esta denúncia já foi encerrada.");
  await db.update(reports).set({ status: input.status }).where(eq(reports.id, input.reportId));
  await db.insert(auditLogs).values({ actorId: input.actorId, action: `report_${input.status}`, targetType: "report", targetId: input.reportId, reason: input.reason?.trim() || null });
  return { success: true };
}

export async function writeAuditLog(input: { actorId?: number; action: string; targetType?: string; targetId?: number; reason?: string }) {
  const db = await getDb();
  if (!db) return;
  await db.insert(auditLogs).values(input);
}


const RESERVED_USERNAMES = new Set(["admin", "administrator", "kobbibox", "kobbi", "suporte", "support", "moderator", "moderador", "official", "oficial"]);

export async function getPublicProfileByUsername(username: string, viewerId?: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select({
    userId: users.id,
    name: users.name,
    accountStatus: users.accountStatus,
    createdAt: users.createdAt,
    username: profiles.username,
    displayName: profiles.displayName,
    iconKey: profiles.iconKey,
    bio: profiles.bio,
    websiteUrl: profiles.websiteUrl,
    avatarUrl: profiles.avatarUrl,
    coverUrl: profiles.coverUrl,
    coverMediaType: profiles.coverMediaType,
    sellerVerified: sellerProfiles.isVerified,
    sellerStatus: sellerProfiles.verificationStatus,
  }).from(profiles)
    .innerJoin(users, eq(profiles.userId, users.id))
    .leftJoin(sellerProfiles, eq(profiles.userId, sellerProfiles.userId))
    .where(and(eq(profiles.username, username), eq(users.accountStatus, "active")))
    .limit(1);
  if (!rows[0]) return undefined;
  const [badges, allFrames, influencer] = await Promise.all([
    db.select().from(userBadges).where(and(eq(userBadges.userId, rows[0].userId), sql`${userBadges.revokedAt} is null`)),
    listIdentityFrames(rows[0].userId),
    db.select().from(influencers).where(and(eq(influencers.userId, rows[0].userId), eq(influencers.status, "active"))).limit(1),
  ]);
  const frames = allFrames.filter(frame => frame.equipped && frame.unlocked);
  const [followerRows, followingRows, postRows, followingRelation, followedByRelation] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(followers).where(eq(followers.followingId, rows[0].userId)),
    db.select({ count: sql<number>`count(*)` }).from(followers).where(eq(followers.followerId, rows[0].userId)),
    db.select({ count: sql<number>`count(*)` }).from(posts).where(and(eq(posts.authorId, rows[0].userId), eq(posts.status, "published"))),
    viewerId ? db.select({ id: followers.id }).from(followers).where(and(eq(followers.followerId, viewerId), eq(followers.followingId, rows[0].userId))).limit(1) : Promise.resolve([]),
    viewerId ? db.select({ id: followers.id }).from(followers).where(and(eq(followers.followerId, rows[0].userId), eq(followers.followingId, viewerId))).limit(1) : Promise.resolve([]),
  ]);
  const isFollowing = Boolean(followingRelation[0]);
  const isFollowedByViewer = Boolean(followedByRelation[0]);
  const [sellerXpRow] = await db.select({ xp: sql<number>`coalesce(sum(${sellerXpEvents.xp}), 0)` }).from(sellerXpEvents).where(eq(sellerXpEvents.sellerId, rows[0].userId));
  const sellerXp = Number(sellerXpRow?.xp ?? 0);
  return { ...rows[0], sellerXp, sellerProgress: rows[0].sellerVerified && rows[0].sellerStatus === "approved" ? getSellerLevel(sellerXp) : null, badges, frames, influencer: influencer[0] ?? null, followerCount: Number(followerRows[0]?.count ?? 0), followingCount: Number(followingRows[0]?.count ?? 0), postCount: Number(postRows[0]?.count ?? 0), isFollowing, isFollowedByViewer, canMessage: Boolean(viewerId && viewerId !== rows[0].userId && ((isFollowing && isFollowedByViewer) || (rows[0].sellerVerified && rows[0].sellerStatus === "approved"))) };
}

export async function updateProfile(input: { userId: number; username?: string; displayName?: string; iconKey?: string; bio?: string; websiteUrl?: string; avatarUrl?: string; coverUrl?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const current = await db.select().from(profiles).where(eq(profiles.userId, input.userId)).limit(1);
  if (!current[0]) throw new Error("Perfil não encontrado");
  const patch: Record<string, unknown> = {};
  if (input.username !== undefined) {
    const username = input.username.trim().toLowerCase();
    if (!/^[a-z0-9_\.]{3,32}$/.test(username) || RESERVED_USERNAMES.has(username)) throw new Error("Username inválido ou reservado");
    if (username !== current[0].username) {
      const duplicate = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.username, username)).limit(1);
      if (duplicate[0]) throw new Error("Este username já está em uso");
      patch.username = username;
    }
  }
  if (input.bio !== undefined) patch.bio = input.bio.trim().slice(0, 500);
  if (input.websiteUrl !== undefined) {
    const website = input.websiteUrl.trim();
    if (website && !/^https?:\/\//i.test(website)) throw new Error("O site deve começar com http:// ou https://");
    patch.websiteUrl = website || null;
  }
  if (input.avatarUrl !== undefined) patch.avatarUrl = input.avatarUrl;
  if (input.coverUrl !== undefined) patch.coverUrl = input.coverUrl;
  if (input.iconKey !== undefined) {
    const icon = PROFILE_ICONS.find(item => item.key === input.iconKey);
    if (!icon) throw new Error("Ícone de perfil indisponível");
    patch.iconKey = icon.key;
  }
  if (input.displayName !== undefined) {
    const displayName = input.displayName.trim().slice(0, 120);
    if (!displayName) throw new Error("Nome de exibição obrigatório");
    const latest = await db.select().from(profileNameChanges).where(eq(profileNameChanges.userId, input.userId)).orderBy(desc(profileNameChanges.changedAt)).limit(1);
    if (latest[0] && latest[0].nextAllowedAt.getTime() > Date.now() && displayName !== (current[0].displayName ?? "")) {
      throw new Error(`Seu nome poderá ser alterado novamente em ${Math.ceil((latest[0].nextAllowedAt.getTime() - Date.now()) / 86400000)} dias.`);
    }
    if (displayName !== (current[0].displayName ?? "")) {
      const changedAt = new Date();
      const nextAllowedAt = new Date(changedAt.getTime() + 30 * 86400000);
      await db.insert(profileNameChanges).values({ userId: input.userId, oldName: current[0].displayName ?? "", newName: displayName, changedAt, nextAllowedAt });
      patch.displayName = displayName;
    }
  }
  if (Object.keys(patch).length) await db.update(profiles).set(patch).where(eq(profiles.userId, input.userId));
  return getPublicProfileByUsername(String(patch.username ?? current[0].username), input.userId);
}

export async function toggleFollow(viewerId: number, followingId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (viewerId === followingId) throw new Error("Você não pode seguir a si mesmo");
  const existing = await db.select().from(followers).where(and(eq(followers.followerId, viewerId), eq(followers.followingId, followingId))).limit(1);
  if (existing[0]) { await db.delete(followers).where(eq(followers.id, existing[0].id)); return { following: false } as const; }
  await db.insert(followers).values({ followerId: viewerId, followingId });
  return { following: true } as const;
}

export function listProfileIcons() {
  return PROFILE_ICONS;
}

export async function uploadProfileImage(input: { userId: number; kind: "avatar" | "cover"; dataBase64: string; contentType: string }) {
  if (!/^image\/(jpeg|png|webp)$/.test(input.contentType)) throw new Error("Formato de imagem não suportado");
  const raw = input.dataBase64.replace(/^data:[^;]+;base64,/, "");
  const bytes = Buffer.from(raw, "base64");
  if (bytes.length < 100 || bytes.length > 5 * 1024 * 1024) throw new Error("A imagem deve ter entre 100 bytes e 5 MB");
  return uploadProfileMedia({ userId: input.userId, kind: input.kind, bytes, contentType: input.contentType });
}

export async function uploadProfileMedia(input: { userId: number; kind: "avatar" | "cover"; bytes: Buffer; contentType: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const extension = input.contentType === "video/quicktime" ? "mov" : input.contentType.split("/")[1] === "jpeg" ? "jpg" : input.contentType.split("/")[1];
  const key = `users/${input.userId}/profile/${input.kind}-${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
  const uploaded = await storagePut(key, input.bytes, input.contentType);
  await db.update(profiles).set(input.kind === "avatar" ? { avatarUrl: uploaded.url } : { coverUrl: uploaded.url, coverMediaType: input.contentType.startsWith("video/") ? "video" : "image" }).where(eq(profiles.userId, input.userId));
  return { url: uploaded.url, key: uploaded.key, mediaType: input.contentType.startsWith("video/") ? "video" : "image" } as const;
}

export async function getIdentityDashboard(userId: number) {
  const db = await getDb();
  if (!db) return { profile: undefined, wallet: { balance: 0, eligibleCents: 0, totalEarned: 0, totalUsed: 0 }, transactions: [], frames: [], badges: [], subscription: null, seller: null };
  const profile = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  const wallet = await db.select().from(kobbiCoinWallets).where(eq(kobbiCoinWallets.userId, userId)).limit(1);
  const transactions = await db.select().from(kobbiCoinTransactions).where(eq(kobbiCoinTransactions.userId, userId)).orderBy(desc(kobbiCoinTransactions.createdAt)).limit(30);
  const frames = await db.select({ id: userFrames.id, key: identityFrames.key, name: identityFrames.name, category: identityFrames.category, description: identityFrames.description, cssToken: identityFrames.cssToken, equipped: userFrames.equipped, source: userFrames.source }).from(userFrames).innerJoin(identityFrames, eq(userFrames.frameId, identityFrames.id)).where(eq(userFrames.userId, userId));
  const badges = await db.select().from(userBadges).where(and(eq(userBadges.userId, userId), sql`${userBadges.revokedAt} is null`));
  const subscription = await db.select({ subscription: subscriptions, plan: subscriptionPlans }).from(subscriptions).innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id)).where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, "active"))).orderBy(desc(subscriptions.startedAt)).limit(1);
  const seller = await db.select({ profile: sellerProfiles, xp: sql<number>`coalesce(sum(${sellerXpEvents.xp}), 0)` }).from(sellerProfiles).leftJoin(sellerXpEvents, eq(sellerProfiles.userId, sellerXpEvents.sellerId)).where(eq(sellerProfiles.userId, userId)).groupBy(sellerProfiles.id).limit(1);
  const sellerSummary = seller[0] ? { ...seller[0], progression: getSellerLevel(Number(seller[0].xp ?? 0)) } : null;
  return { profile: profile[0], wallet: wallet[0] ?? { balance: 0, eligibleCents: 0, totalEarned: 0, totalUsed: 0 }, transactions, frames, badges, subscription: subscription[0] ?? null, seller: sellerSummary };
}

export async function getMonthlyRankings() {
  const db = await getDb();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const period = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(now);
  if (!db) return { period, buyers: [], sellers: [] };
  const buyerRows = await db.select({ userId: users.id, username: profiles.username, displayName: profiles.displayName, avatarUrl: profiles.avatarUrl, totalSpent: sql<number>`coalesce(sum(${orders.total}), 0)`, purchaseCount: sql<number>`count(${orders.id})` })
    .from(orders).innerJoin(users, eq(orders.buyerId, users.id)).innerJoin(profiles, eq(users.id, profiles.userId))
    .where(and(eq(orders.status, "completed"), gte(orders.createdAt, monthStart)))
    .groupBy(users.id, profiles.username, profiles.displayName, profiles.avatarUrl)
    .orderBy(desc(sql`sum(${orders.total})`), desc(sql`count(${orders.id})`)).limit(10);
  const sellerRows = await db.select({ userId: users.id, username: profiles.username, displayName: profiles.displayName, avatarUrl: profiles.avatarUrl, completedUnits: sql<number>`coalesce(sum(${orderItems.quantity}), 0)`, revenue: sql<number>`coalesce(sum(${orderItems.unitPrice} * ${orderItems.quantity}), 0)` })
    .from(orderItems).innerJoin(orders, eq(orderItems.orderId, orders.id)).innerJoin(users, eq(orderItems.sellerId, users.id)).innerJoin(profiles, eq(users.id, profiles.userId)).innerJoin(sellerProfiles, eq(users.id, sellerProfiles.userId))
    .where(and(eq(orders.status, "completed"), gte(orders.createdAt, monthStart), eq(sellerProfiles.isVerified, true), eq(sellerProfiles.verificationStatus, "approved")))
    .groupBy(users.id, profiles.username, profiles.displayName, profiles.avatarUrl)
    .orderBy(desc(sql`sum(${orderItems.quantity})`), desc(sql`sum(${orderItems.unitPrice} * ${orderItems.quantity})`)).limit(10);
  return {
    period,
    buyers: buyerRows.map((row, index) => ({ ...row, rank: index + 1, totalSpent: Number(row.totalSpent), purchaseCount: Number(row.purchaseCount), xp: Math.floor(Number(row.totalSpent)), level: Math.floor(Math.floor(Number(row.totalSpent)) / 100) + 1 })),
    sellers: sellerRows.map((row, index) => ({ ...row, rank: index + 1, completedUnits: Number(row.completedUnits), revenue: Number(row.revenue), xp: Number(row.completedUnits) * 25, level: Math.floor(Number(row.completedUnits) * 25 / 100) + 1 })),
  };
}

export async function listIdentityFrames(userId: number) {
  const db = await getDb();
  if (!db) return [];
  await ensureIdentityCatalog(db);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [buyerXpRows, sellerXpRows, sellerRows, activePlans, activeInfluencer, rankings] = await Promise.all([
    db.select({ xp: sql<number>`floor(coalesce(sum(${orders.total}), 0))` }).from(orders).where(and(eq(orders.buyerId, userId), eq(orders.status, "completed"), gte(orders.createdAt, monthStart))),
    db.select({ xp: sql<number>`coalesce(sum(${orderItems.quantity}), 0) * 25` }).from(orderItems).innerJoin(orders, eq(orderItems.orderId, orders.id)).where(and(eq(orderItems.sellerId, userId), eq(orders.status, "completed"), gte(orders.createdAt, monthStart))),
    db.select({ verified: sellerProfiles.isVerified, status: sellerProfiles.verificationStatus }).from(sellerProfiles).where(eq(sellerProfiles.userId, userId)).limit(1),
    db.select({ plan: subscriptionPlans.key }).from(subscriptions).innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id)).where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, "active"))),
    db.select({ id: influencers.id }).from(influencers).where(and(eq(influencers.userId, userId), eq(influencers.status, "active"))).limit(1),
    getMonthlyRankings(),
  ]);
  const buyerXp = Number(buyerXpRows[0]?.xp ?? 0);
  const sellerXp = Number(sellerXpRows[0]?.xp ?? 0);
  const communityLevel = Math.max(1, Math.floor(Math.max(buyerXp, sellerXp) / 100) + 1);
  const sellerLevel = Math.max(1, Math.floor(sellerXp / 100) + 1);
  const sellerVerified = Boolean(sellerRows[0]?.verified && sellerRows[0]?.status === "approved");
  const planKeys = new Set(activePlans.map(row => row.plan));
  const buyerRank = rankings.buyers.findIndex(row => row.userId === userId) + 1;
  const sellerRank = rankings.sellers.findIndex(row => row.userId === userId) + 1;
  const rows = await db.select({ id: identityFrames.id, key: identityFrames.key, name: identityFrames.name, category: identityFrames.category, rarity: identityFrames.rarity, description: identityFrames.description, cssToken: identityFrames.cssToken, requiredLevel: identityFrames.requiredLevel, requiredPlan: identityFrames.requiredPlan, equipped: userFrames.equipped }).from(identityFrames).leftJoin(userFrames, and(eq(userFrames.frameId, identityFrames.id), eq(userFrames.userId, userId))).where(eq(identityFrames.active, true)).orderBy(asc(identityFrames.category), asc(identityFrames.id));
  return rows.map(frame => {
    const rankBuyer = frame.key.startsWith("monthly-buyer-top-");
    const rankSeller = frame.key.startsWith("monthly-seller-top-");
    const requiredRank = rankBuyer || rankSeller ? Number(frame.key.slice(-1)) : 0;
    const levelEligible = frame.category === "seller" ? sellerVerified && sellerLevel >= (frame.requiredLevel ?? 1) : communityLevel >= (frame.requiredLevel ?? 1);
    const planEligible = !frame.requiredPlan || planKeys.has(frame.requiredPlan);
    const influencerEligible = frame.category !== "influencer" || Boolean(activeInfluencer[0]);
    const rankEligible = !requiredRank || (rankBuyer ? buyerRank > 0 && buyerRank <= requiredRank : sellerVerified && sellerRank > 0 && sellerRank <= requiredRank);
    return { ...frame, unlocked: levelEligible && planEligible && influencerEligible && rankEligible, currentLevel: frame.category === "seller" ? sellerLevel : communityLevel, currentRank: rankBuyer ? buyerRank || null : rankSeller ? sellerRank || null : null, eligibilityMessage: rankEligible ? (levelEligible ? "Elegível para esta moldura" : `Você não está elegível para esta moldura · nível ${frame.requiredLevel ?? 1}`) : `Você não está elegível para esta moldura · precisa estar no Top ${requiredRank}`, equipped: Boolean(frame.equipped) && levelEligible && planEligible && influencerEligible && rankEligible };
  });
}

export async function equipIdentityFrame(userId: number, frameId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const frame = (await listIdentityFrames(userId)).find(item => item.id === frameId);
  if (!frame) throw new Error("Moldura indisponível");
  if (!frame.unlocked) throw new Error(frame.eligibilityMessage);
  let owned = await db.select().from(userFrames).where(and(eq(userFrames.userId, userId), eq(userFrames.frameId, frameId))).limit(1);
  if (!owned[0]) { await db.insert(userFrames).values({ userId, frameId, source: "preview", equipped: false }); owned = await db.select().from(userFrames).where(and(eq(userFrames.userId, userId), eq(userFrames.frameId, frameId))).limit(1); }
  await db.transaction(async tx => {
    await tx.update(userFrames).set({ equipped: false }).where(eq(userFrames.userId, userId));
    await tx.update(userFrames).set({ equipped: true }).where(eq(userFrames.id, owned[0]!.id));
  });
  return { success: true };
}

export async function listSubscriptionPlans() {
  const db = await getDb();
  if (!db) return [];
  await ensureIdentityCatalog(db);
  return db.select().from(subscriptionPlans).where(eq(subscriptionPlans.active, true)).orderBy(asc(subscriptionPlans.price));
}

export async function getKobbiCoinWallet(userId: number) {
  const db = await getDb();
  if (!db) return { balance: 0, eligibleCents: 0, totalEarned: 0, totalUsed: 0, transactions: [] };
  const wallet = await db.select().from(kobbiCoinWallets).where(eq(kobbiCoinWallets.userId, userId)).limit(1);
  const transactions = await db.select().from(kobbiCoinTransactions).where(eq(kobbiCoinTransactions.userId, userId)).orderBy(desc(kobbiCoinTransactions.createdAt)).limit(50);
  return { ...(wallet[0] ?? { balance: 0, eligibleCents: 0, totalEarned: 0, totalUsed: 0 }), transactions };
}

export async function listRewardProducts() {
  const db = await getDb();
  if (!db) return [];
  await ensureIdentityCatalog(db);
  return db.select().from(rewardProducts).where(and(eq(rewardProducts.active, true), gte(rewardProducts.stock, 0))).orderBy(asc(rewardProducts.coinCost));
}

export async function redeemKobbiCoins(input: { userId: number; rewardProductId: number; idempotencyKey: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async tx => {
    const previous = await tx.select().from(kobbiCoinRedemptions).where(eq(kobbiCoinRedemptions.idempotencyKey, input.idempotencyKey)).limit(1);
    if (previous[0]) return previous[0];
    const reward = await tx.select().from(rewardProducts).where(and(eq(rewardProducts.id, input.rewardProductId), eq(rewardProducts.active, true))).limit(1);
    if (!reward[0] || reward[0].stock < 1) throw new Error("Recompensa indisponível");
    const wallet = await tx.select().from(kobbiCoinWallets).where(eq(kobbiCoinWallets.userId, input.userId)).limit(1);
    if (!wallet[0] || wallet[0].balance < reward[0].coinCost) throw new Error("Saldo de Xoud Coins insuficiente");
    const redemption = await tx.insert(kobbiCoinRedemptions).values({ userId: input.userId, rewardProductId: input.rewardProductId, coins: reward[0].coinCost, idempotencyKey: input.idempotencyKey, status: "pending" });
    const redemptionId = Number(redemption[0].insertId);
    await tx.update(rewardProducts).set({ stock: sql`${rewardProducts.stock} - 1` }).where(eq(rewardProducts.id, input.rewardProductId));
    await tx.update(kobbiCoinWallets).set({ balance: sql`${kobbiCoinWallets.balance} - ${reward[0].coinCost}`, totalUsed: sql`${kobbiCoinWallets.totalUsed} + ${reward[0].coinCost}` }).where(eq(kobbiCoinWallets.userId, input.userId));
    await tx.insert(kobbiCoinTransactions).values({ userId: input.userId, type: "redeem", coins: -reward[0].coinCost, redemptionId, idempotencyKey: `redeem:${input.idempotencyKey}`, status: "posted", metadata: JSON.stringify({ rewardProductId: input.rewardProductId }) });
    return { id: redemptionId, status: "pending" as const, coins: reward[0].coinCost };
  });
}

export async function adminGrantInfluencer(input: { actorId: number; userId: number; category: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(influencers).values({ userId: input.userId, category: input.category, status: "active", grantedBy: input.actorId }).onDuplicateKeyUpdate({ set: { category: input.category, status: "active", grantedBy: input.actorId, revokedAt: null } });
  await db.insert(userBadges).values({ userId: input.userId, badgeKey: "official-influencer", label: "Influenciador Oficial XOUD PLAY", category: "influencer", grantedBy: input.actorId });
  await writeAuditLog({ actorId: input.actorId, action: "grant_influencer", targetType: "user", targetId: input.userId, reason: input.category });
  return { success: true } as const;
}

export async function adminRevokeInfluencer(actorId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(influencers).set({ status: "revoked", revokedAt: new Date() }).where(eq(influencers.userId, userId));
  await db.update(userBadges).set({ revokedAt: new Date() }).where(and(eq(userBadges.userId, userId), eq(userBadges.badgeKey, "official-influencer")));
  await writeAuditLog({ actorId, action: "revoke_influencer", targetType: "user", targetId: userId });
  return { success: true } as const;
}


async function ensureIdentityCatalog(db: NonNullable<Awaited<ReturnType<typeof getDb>>>) {
  const frames = [
    { key: "seller-novato", name: "Novato XOUD PLAY", category: "seller" as const, rarity: "common" as const, description: "Moldura roxa base para os primeiros passos como vendedor.", cssToken: "frame-seller-novato", requiredLevel: 1, requiredPlan: null, active: true },
    { key: "seller-aprendiz", name: "Aprendiz XOUD PLAY", category: "seller" as const, rarity: "rare" as const, description: "Roxo com neon para quem está ganhando ritmo.", cssToken: "frame-seller-aprendiz", requiredLevel: 11, requiredPlan: null, active: true },
    { key: "seller-explorador", name: "Explorador XOUD PLAY", category: "seller" as const, rarity: "epic" as const, description: "Roxo e azul neon para vendedores em evolução.", cssToken: "frame-seller-explorador", requiredLevel: 21, requiredPlan: null, active: true },
    { key: "seller-elite", name: "Elite XOUD PLAY", category: "seller" as const, rarity: "legendary" as const, description: "Efeito premium para vendedores de alto nível.", cssToken: "frame-seller-elite", requiredLevel: 31, requiredPlan: null, active: true },
    { key: "seller-master", name: "XOUD PLAY Master", category: "seller" as const, rarity: "exclusive" as const, description: "A moldura mais exclusiva da progressão de vendedor.", cssToken: "frame-seller-master", requiredLevel: 100, requiredPlan: null, active: true },
    { key: "subscriber-pro", name: "XOUD PLAY Pro", category: "subscriber" as const, rarity: "rare" as const, description: "Roxo, neon e coroa para assinantes Pro.", cssToken: "frame-subscriber-pro", requiredLevel: null, requiredPlan: "kobbi_pro", active: true },
    { key: "subscriber-ultra", name: "XOUD PLAY Ultra", category: "subscriber" as const, rarity: "epic" as const, description: "Violeta, magenta e partículas holográficas.", cssToken: "frame-subscriber-ultra", requiredLevel: null, requiredPlan: "kobbi_ultra", active: true },
    { key: "subscriber-ultra-max", name: "XOUD PLAY Ultra Max", category: "subscriber" as const, rarity: "legendary" as const, description: "O acabamento máximo com ouro e coroa XOUD PLAY.", cssToken: "frame-subscriber-ultra-max", requiredLevel: null, requiredPlan: "kobbi_ultra_max", active: true },
    { key: "influencer-official", name: "Influenciador Oficial", category: "influencer" as const, rarity: "exclusive" as const, description: "Moldura oficial animada para criadores reconhecidos.", cssToken: "frame-influencer-official", requiredLevel: null, requiredPlan: null, active: true },
    { key: "anime-naruto-kurama", name: "Naruto · Modo Kurama", category: "special" as const, rarity: "common" as const, description: "Chamas de Kurama em movimento para avatar e capa.", cssToken: "frame-anime-naruto-kurama", requiredLevel: 1, requiredPlan: null, active: true },
    { key: "anime-kakashi-raikiri", name: "Kakashi · Raikiri", category: "special" as const, rarity: "rare" as const, description: "Eletricidade azul animada em duas molduras combinadas.", cssToken: "frame-anime-kakashi-raikiri", requiredLevel: 2, requiredPlan: null, active: true },
    { key: "anime-gaara-iron-sand", name: "Gaara · Areia de Ferro", category: "special" as const, rarity: "rare" as const, description: "Areia dourada e selo vermelho para avatar e capa.", cssToken: "frame-anime-gaara-iron-sand", requiredLevel: 3, requiredPlan: null, active: true },
    { key: "anime-sasuke-rinnegan", name: "Sasuke · Rinnegan", category: "special" as const, rarity: "epic" as const, description: "Chidori e aura violeta em uma moldura animada dupla.", cssToken: "frame-anime-sasuke-rinnegan", requiredLevel: 4, requiredPlan: null, active: true },
    { key: "anime-minato-yellow-flash", name: "Minato · Relâmpago Amarelo", category: "special" as const, rarity: "epic" as const, description: "Relâmpagos dourados com acabamento de Hokage.", cssToken: "frame-anime-minato-yellow-flash", requiredLevel: 5, requiredPlan: null, active: true },
    { key: "anime-itachi-akatsuki", name: "Itachi · Corvos da Akatsuki", category: "special" as const, rarity: "legendary" as const, description: "Corvos e nuvens da Akatsuki em uma moldura lendária.", cssToken: "frame-anime-itachi-akatsuki", requiredLevel: 6, requiredPlan: null, active: true },
    { key: "anime-madara-susanoo", name: "Madara · Susanoo Perfeito", category: "special" as const, rarity: "exclusive" as const, description: "Susanoo animado para os níveis mais altos da comunidade.", cssToken: "frame-anime-madara-susanoo", requiredLevel: 7, requiredPlan: null, active: true },
    { key: "monthly-buyer-top-1", name: "Top Comprador · 1º lugar", category: "special" as const, rarity: "exclusive" as const, description: "Reconhecimento mensal para o primeiro lugar em compras concluídas.", cssToken: "frame-monthly-buyer-gold", requiredLevel: null, requiredPlan: null, active: true },
    { key: "monthly-buyer-top-3", name: "Top Comprador · Top 3", category: "special" as const, rarity: "legendary" as const, description: "Moldura mensal para os três maiores compradores.", cssToken: "frame-monthly-buyer-silver", requiredLevel: null, requiredPlan: null, active: true },
    { key: "monthly-seller-top-1", name: "Top Vendedor · 1º lugar", category: "special" as const, rarity: "exclusive" as const, description: "Reconhecimento mensal para o primeiro lugar em vendas verificadas.", cssToken: "frame-monthly-seller-gold", requiredLevel: null, requiredPlan: null, active: true },
    { key: "monthly-seller-top-3", name: "Top Vendedor · Top 3", category: "special" as const, rarity: "legendary" as const, description: "Moldura mensal para os três maiores vendedores verificados.", cssToken: "frame-monthly-seller-silver", requiredLevel: null, requiredPlan: null, active: true },
  ];
  for (const frame of frames) await db.insert(identityFrames).values(frame).onDuplicateKeyUpdate({ set: { name: frame.name, category: frame.category, rarity: frame.rarity, description: frame.description, cssToken: frame.cssToken, requiredLevel: frame.requiredLevel, requiredPlan: frame.requiredPlan, active: true } });
  await db.update(identityFrames).set({ active: false }).where(sql`${identityFrames.key} in ('anime-sakura', 'anime-neon', 'anime-spirit', 'anime-mecha')`);
  const plans = [
    { key: "kobbi_pro", name: "XOUD PLAY Pro", price: "9.99", frameKey: "subscriber-pro", discountPercent: "0", active: true },
    { key: "kobbi_ultra", name: "XOUD PLAY Ultra", price: "29.99", frameKey: "subscriber-ultra", discountPercent: "0", active: true },
    { key: "kobbi_ultra_max", name: "XOUD PLAY Ultra Max", price: "49.99", frameKey: "subscriber-ultra-max", discountPercent: "20", active: true },
  ];
  for (const plan of plans) await db.insert(subscriptionPlans).values(plan).onDuplicateKeyUpdate({ set: { name: plan.name, price: plan.price, frameKey: plan.frameKey, discountPercent: plan.discountPercent, active: true } });
}


export async function awardKobbiCoinsForCompletedOrder(input: { buyerId: number; orderId: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  return db.transaction(async tx => {
    const order = await tx.select().from(orders).where(and(eq(orders.id, input.orderId), eq(orders.buyerId, input.buyerId), eq(orders.status, "completed"))).limit(1);
    if (!order[0]) throw new Error("A compra ainda não é elegível para Xoud Coins");
    const idempotencyKey = `order:${input.orderId}:kobbi-coins`;
    const existing = await tx.select().from(kobbiCoinTransactions).where(eq(kobbiCoinTransactions.idempotencyKey, idempotencyKey)).limit(1);
    if (existing[0]) return existing[0];
    const wallet = await tx.select().from(kobbiCoinWallets).where(eq(kobbiCoinWallets.userId, input.buyerId)).limit(1);
    if (!wallet[0]) await tx.insert(kobbiCoinWallets).values({ userId: input.buyerId, balance: 0, eligibleCents: 0, totalEarned: 0, totalUsed: 0 });
    const current = wallet[0] ?? { balance: 0, eligibleCents: 0, totalEarned: 0, totalUsed: 0 };
    const purchaseCents = Math.round(Number(order[0].total) * 100);
    const award = calculateKobbiCoinAward(current.eligibleCents, purchaseCents);
    await tx.update(kobbiCoinWallets).set({ balance: current.balance + award.coins, eligibleCents: award.eligibleCents, totalEarned: current.totalEarned + award.coins }).where(eq(kobbiCoinWallets.userId, input.buyerId));
    const inserted = await tx.insert(kobbiCoinTransactions).values({ userId: input.buyerId, type: "earn", coins: award.coins, eligibleCents: award.eligibleCents, orderId: input.orderId, idempotencyKey, status: "posted", metadata: JSON.stringify({ purchaseCents }) });
    return { id: Number(inserted[0].insertId), coins: award.coins, eligibleCents: award.eligibleCents, idempotencyKey };
  });
}


export async function adminGrantOfficialBadge(input: { actorId: number; userId: number; category: "influencer" | "company"; label: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const badgeKey = input.category === "company" ? "official-company" : "official-influencer";
  await db.insert(userBadges).values({ userId: input.userId, badgeKey, label: input.label, category: input.category, grantedBy: input.actorId }).onDuplicateKeyUpdate({ set: { label: input.label, grantedBy: input.actorId, revokedAt: null } });
  if (input.category === "influencer") await db.insert(influencers).values({ userId: input.userId, category: "official", status: "active", grantedBy: input.actorId }).onDuplicateKeyUpdate({ set: { status: "active", grantedBy: input.actorId, revokedAt: null } });
  await writeAuditLog({ actorId: input.actorId, action: `grant_${input.category}_badge`, targetType: "user", targetId: input.userId, reason: input.label });
  return { success: true, badgeKey } as const;
}

export async function adminRevokeOfficialBadge(input: { actorId: number; userId: number; category: "influencer" | "company" }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const badgeKey = input.category === "company" ? "official-company" : "official-influencer";
  await db.update(userBadges).set({ revokedAt: new Date() }).where(and(eq(userBadges.userId, input.userId), eq(userBadges.badgeKey, badgeKey)));
  if (input.category === "influencer") await db.update(influencers).set({ status: "revoked", revokedAt: new Date() }).where(eq(influencers.userId, input.userId));
  await writeAuditLog({ actorId: input.actorId, action: `revoke_${input.category}_badge`, targetType: "user", targetId: input.userId });
  return { success: true } as const;
}
