import { TRPCError } from "@trpc/server";
import { and, asc, desc, eq, gte, isNull, like, lte, or, sql } from "drizzle-orm";
import { z } from "zod";
import {
  comments, conversations, favorites, follows, listings, messages, notifications,
  postLikes, posts, profiles, users, membershipPlans, subscriptions,
} from "../drizzle/schema";
import { awardXp, createNotification, ensureMembershipPlans, ensureProfile, requireDb } from "./db";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { cancelMembershipSubscription, createMembershipCheckout } from "./stripe";

const categoryList = ["PC Gamer", "Placas de vídeo", "Processadores", "Memória RAM", "SSD e HD", "Consoles", "Controles", "Monitores", "Periféricos", "Acessórios", "Cadeiras gamer", "Colecionáveis"] as const;
const feedCategories = ["Geral", "PC Gamer", "PlayStation", "Xbox", "Nintendo", "GTA/FiveM", "Esports", "Lançamentos", "Hardware", "Setup Gamer", "Dúvidas"] as const;
const idInput = z.object({ id: z.number().int().positive() });

const serializeUser = (user: typeof users.$inferSelect | undefined | null, profile: typeof profiles.$inferSelect | undefined | null) => ({
  id: user?.id ?? 0,
  name: user?.name || "Jogador XOUD",
  username: profile?.username || `player${user?.id ?? ""}`,
  avatarUrl: profile?.avatarUrl || null,
  level: profile?.level || "PRO",
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  market: router({
    categories: publicProcedure.query(() => categoryList),
    list: publicProcedure.input(z.object({
      search: z.string().trim().max(120).optional(),
      category: z.string().max(64).optional(),
      condition: z.string().max(32).optional(),
      location: z.string().max(80).optional(),
      minPrice: z.number().nonnegative().optional(),
      maxPrice: z.number().nonnegative().optional(),
      sort: z.enum(["recent", "price_asc", "price_desc"]).default("recent"),
      limit: z.number().int().min(1).max(50).default(24),
    }).default({ sort: "recent", limit: 24 })).query(async ({ input }) => {
      const db = await requireDb();
      const filters = [eq(listings.status, "published")];
      if (input.search) filters.push(or(like(listings.title, `%${input.search}%`), like(listings.description, `%${input.search}%`))!);
      if (input.category && input.category !== "Todas") filters.push(eq(listings.category, input.category));
      if (input.condition && input.condition !== "Todas") filters.push(eq(listings.condition, input.condition as any));
      if (input.location) filters.push(or(like(listings.city, `%${input.location}%`), like(listings.state, `%${input.location}%`))!);
      if (input.minPrice !== undefined) filters.push(gte(listings.price, input.minPrice.toFixed(2)));
      if (input.maxPrice !== undefined) filters.push(lte(listings.price, input.maxPrice.toFixed(2)));
      const order = input.sort === "price_asc" ? asc(listings.price) : input.sort === "price_desc" ? desc(listings.price) : desc(listings.createdAt);
      const rows = await db.select({ listing: listings, seller: users, profile: profiles })
        .from(listings).leftJoin(users, eq(users.id, listings.sellerId)).leftJoin(profiles, eq(profiles.userId, listings.sellerId))
        .where(and(...filters)).orderBy(order).limit(input.limit);
      return rows.map(row => ({ ...row.listing, seller: serializeUser(row.seller ?? undefined, row.profile ?? undefined) }));
    }),
    get: publicProcedure.input(idInput).query(async ({ input }) => {
      const db = await requireDb();
      const row = await db.select({ listing: listings, seller: users, profile: profiles }).from(listings)
        .leftJoin(users, eq(users.id, listings.sellerId)).leftJoin(profiles, eq(profiles.userId, listings.sellerId))
        .where(and(eq(listings.id, input.id), eq(listings.status, "published"))).limit(1);
      if (!row[0]) throw new TRPCError({ code: "NOT_FOUND", message: "Anúncio não encontrado" });
      return { ...row[0].listing, seller: serializeUser(row[0].seller ?? undefined, row[0].profile ?? undefined) };
    }),
    mine: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      return db.select().from(listings).where(eq(listings.sellerId, ctx.user.id)).orderBy(desc(listings.createdAt));
    }),
    update: protectedProcedure.input(z.object({
      id: z.number().int().positive(), title: z.string().trim().min(5).max(160).optional(), description: z.string().trim().min(20).max(5000).optional(),
      category: z.string().min(2).max(64).optional(), condition: z.enum(["Novo", "Seminovo", "Usado", "Para peças"]).optional(),
      price: z.number().positive().max(99999999).optional(), city: z.string().trim().min(2).max(72).optional(), state: z.string().trim().length(2).optional(),
      deliveryType: z.enum(["Entrega", "Retirada", "Entrega ou retirada"]).optional(), warranty: z.string().max(160).nullable().optional(), invoice: z.boolean().optional(),
    })).mutation(async ({ input, ctx }) => {
      const db = await requireDb();
      const existing = await db.select().from(listings).where(and(eq(listings.id, input.id), eq(listings.sellerId, ctx.user.id))).limit(1);
      if (!existing[0]) throw new TRPCError({ code: "NOT_FOUND", message: "Anúncio não encontrado ou sem permissão" });
      await db.update(listings).set({
        title: input.title ?? existing[0].title, description: input.description ?? existing[0].description, category: input.category ?? existing[0].category,
        condition: input.condition ?? existing[0].condition, price: input.price === undefined ? existing[0].price : input.price.toFixed(2), city: input.city ?? existing[0].city,
        state: input.state?.toUpperCase() ?? existing[0].state, deliveryType: input.deliveryType ?? existing[0].deliveryType, warranty: input.warranty === undefined ? existing[0].warranty : input.warranty,
        invoice: input.invoice ?? existing[0].invoice,
      }).where(eq(listings.id, input.id));
      return { success: true };
    }),
    setStatus: protectedProcedure.input(z.object({ id: z.number().int().positive(), status: z.enum(["published", "paused", "sold"]) })).mutation(async ({ input, ctx }) => {
      const db = await requireDb();
      const updated = await db.update(listings).set({ status: input.status }).where(and(eq(listings.id, input.id), eq(listings.sellerId, ctx.user.id))).returning({ id: listings.id });
      if (!updated.length) throw new TRPCError({ code: "NOT_FOUND", message: "Anúncio não encontrado ou sem permissão" });
      return { success: true };
    }),
    remove: protectedProcedure.input(idInput).mutation(async ({ input, ctx }) => {
      const db = await requireDb();
      const removed = await db.delete(listings).where(and(eq(listings.id, input.id), eq(listings.sellerId, ctx.user.id))).returning({ id: listings.id });
      if (!removed.length) throw new TRPCError({ code: "NOT_FOUND", message: "Anúncio não encontrado ou sem permissão" });
      return { success: true };
    }),
    create: protectedProcedure.input(z.object({
      title: z.string().trim().min(5).max(160), description: z.string().trim().min(20).max(5000),
      category: z.string().min(2).max(64), brand: z.string().max(96).optional(), model: z.string().max(96).optional(),
      condition: z.enum(["Novo", "Seminovo", "Usado", "Para peças"]), price: z.number().positive().max(99999999),
      city: z.string().trim().min(2).max(72), state: z.string().trim().length(2), deliveryType: z.enum(["Entrega", "Retirada", "Entrega ou retirada"]),
      warranty: z.string().max(160).optional(), invoice: z.boolean().default(false), coverImageUrl: z.string().url().optional(),
    })).mutation(async ({ input, ctx }) => {
      const db = await requireDb();
      const inserted = await db.insert(listings).values({
        sellerId: ctx.user.id,
        title: input.title,
        description: input.description,
        category: input.category,
        brand: input.brand ?? null,
        model: input.model ?? null,
        condition: input.condition,
        price: input.price.toFixed(2),
        city: input.city,
        state: input.state.toUpperCase(),
        deliveryType: input.deliveryType,
        warranty: input.warranty ?? null,
        invoice: input.invoice,
        coverImageUrl: input.coverImageUrl ?? null,
        status: "published",
      }).returning({ id: listings.id });
      const id = Number(inserted[0].id);
      await awardXp(ctx.user.id, "listing_created", 40);
      return { id };
    }),
    toggleFavorite: protectedProcedure.input(idInput).mutation(async ({ input, ctx }) => {
      const db = await requireDb();
      const current = await db.select().from(favorites).where(and(eq(favorites.userId, ctx.user.id), eq(favorites.listingId, input.id))).limit(1);
      if (current[0]) { await db.delete(favorites).where(eq(favorites.id, current[0].id)); return { favorited: false }; }
      await db.insert(favorites).values({ userId: ctx.user.id, listingId: input.id });
      return { favorited: true };
    }),
    favorites: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      const rows = await db.select({ listing: listings }).from(favorites).innerJoin(listings, eq(listings.id, favorites.listingId)).where(eq(favorites.userId, ctx.user.id)).orderBy(desc(favorites.createdAt));
      return rows.map(row => row.listing);
    }),
  }),

  feed: router({
    categories: publicProcedure.query(() => feedCategories),
    list: publicProcedure.input(z.object({ category: z.string().optional(), limit: z.number().int().min(1).max(40).default(20) }).default({ limit: 20 })).query(async ({ input, ctx }) => {
      const db = await requireDb();
      const filters = [eq(posts.status, "published")];
      if (input.category && input.category !== "Todos") filters.push(eq(posts.category, input.category));
      const rows = await db.select({ post: posts, author: users, profile: profiles }).from(posts)
        .leftJoin(users, eq(users.id, posts.authorId)).leftJoin(profiles, eq(profiles.userId, posts.authorId))
        .where(and(...filters)).orderBy(desc(posts.createdAt)).limit(input.limit);
      const ids = rows.map(row => row.post.id);
      if (!ids.length) return [];
      const likes = await db.select({ postId: postLikes.postId, count: sql<number>`count(*)` }).from(postLikes).where(sql`${postLikes.postId} in (${sql.join(ids.map(id => sql`${id}`), sql`, `)})`).groupBy(postLikes.postId);
      const liked = ctx.user ? await db.select().from(postLikes).where(and(eq(postLikes.userId, ctx.user.id), sql`${postLikes.postId} in (${sql.join(ids.map(id => sql`${id}`), sql`, `)})`)) : [];
      const likeMap = new Map(likes.map(item => [item.postId, Number(item.count)]));
      const likedSet = new Set(liked.map(item => item.postId));
      const result = [];
      for (const row of rows) {
        const commentCount = await db.select({ count: sql<number>`count(*)` }).from(comments).where(eq(comments.postId, row.post.id));
        result.push({ ...row.post, author: serializeUser(row.author ?? undefined, row.profile ?? undefined), likes: likeMap.get(row.post.id) || 0, comments: Number(commentCount[0]?.count || 0), liked: likedSet.has(row.post.id) });
      }
      return result;
    }),
    create: protectedProcedure.input(z.object({ category: z.string().min(2).max(64), content: z.string().trim().min(3).max(5000) })).mutation(async ({ input, ctx }) => {
      const db = await requireDb();
      const inserted = await db.insert(posts).values({ authorId: ctx.user.id, category: input.category, content: input.content, status: "published" }).returning({ id: posts.id });
      await awardXp(ctx.user.id, "post_created", 20);
      return { id: Number(inserted[0].id) };
    }),
    toggleLike: protectedProcedure.input(idInput).mutation(async ({ input, ctx }) => {
      const db = await requireDb();
      const current = await db.select().from(postLikes).where(and(eq(postLikes.userId, ctx.user.id), eq(postLikes.postId, input.id))).limit(1);
      if (current[0]) { await db.delete(postLikes).where(eq(postLikes.id, current[0].id)); return { liked: false }; }
      await db.insert(postLikes).values({ userId: ctx.user.id, postId: input.id });
      const post = await db.select().from(posts).where(eq(posts.id, input.id)).limit(1);
      if (post[0] && post[0].authorId !== ctx.user.id) await createNotification(post[0].authorId, "like", "Nova curtida no seu post", `${ctx.user.name || "Alguém"} curtiu uma publicação sua.`, "/feed");
      return { liked: true };
    }),
    comment: protectedProcedure.input(z.object({ postId: z.number().int().positive(), content: z.string().trim().min(1).max(1000), parentId: z.number().int().positive().optional() })).mutation(async ({ input, ctx }) => {
      const db = await requireDb();
      await db.insert(comments).values({ postId: input.postId, authorId: ctx.user.id, content: input.content, parentId: input.parentId ?? null });
      const post = await db.select().from(posts).where(eq(posts.id, input.postId)).limit(1);
      if (post[0] && post[0].authorId !== ctx.user.id) await createNotification(post[0].authorId, "comment", "Novo comentário", `${ctx.user.name || "Alguém"} comentou no seu post.`, "/feed");
      return { success: true };
    }),
    comments: publicProcedure.input(idInput).query(async ({ input }) => {
      const db = await requireDb();
      const rows = await db.select({ comment: comments, author: users, profile: profiles }).from(comments)
        .leftJoin(users, eq(users.id, comments.authorId)).leftJoin(profiles, eq(profiles.userId, comments.authorId))
        .where(eq(comments.postId, input.id)).orderBy(asc(comments.createdAt));
      return rows.map(row => ({ ...row.comment, author: serializeUser(row.author ?? undefined, row.profile ?? undefined) }));
    }),
  }),

  profile: router({
    me: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      const profile = await ensureProfile(ctx.user.id, ctx.user.name);
      const userPosts = await db.select({ count: sql<number>`count(*)` }).from(posts).where(and(eq(posts.authorId, ctx.user.id), eq(posts.status, "published")));
      const userListings = await db.select({ count: sql<number>`count(*)` }).from(listings).where(and(eq(listings.sellerId, ctx.user.id), eq(listings.status, "published")));
      const followers = await db.select({ count: sql<number>`count(*)` }).from(follows).where(eq(follows.followingId, ctx.user.id));
      const following = await db.select({ count: sql<number>`count(*)` }).from(follows).where(eq(follows.followerId, ctx.user.id));
      return { user: ctx.user, profile, stats: { posts: Number(userPosts[0]?.count || 0), listings: Number(userListings[0]?.count || 0), followers: Number(followers[0]?.count || 0), following: Number(following[0]?.count || 0) } };
    }),
    update: protectedProcedure.input(z.object({ username: z.string().trim().min(3).max(32).regex(/^[a-zA-Z0-9_]+$/), bio: z.string().max(280).optional(), city: z.string().max(96).optional() })).mutation(async ({ input, ctx }) => {
      const db = await requireDb();
      await ensureProfile(ctx.user.id, ctx.user.name);
      await db.update(profiles).set({ username: input.username, bio: input.bio ?? null, city: input.city ?? null }).where(eq(profiles.userId, ctx.user.id));
      return { success: true };
    }),
    follow: protectedProcedure.input(idInput).mutation(async ({ input, ctx }) => {
      if (input.id === ctx.user.id) throw new TRPCError({ code: "BAD_REQUEST", message: "Você não pode seguir a si mesmo" });
      const db = await requireDb();
      const current = await db.select().from(follows).where(and(eq(follows.followerId, ctx.user.id), eq(follows.followingId, input.id))).limit(1);
      if (current[0]) { await db.delete(follows).where(eq(follows.id, current[0].id)); return { following: false }; }
      await db.insert(follows).values({ followerId: ctx.user.id, followingId: input.id });
      await createNotification(input.id, "follow", "Novo seguidor", `${ctx.user.name || "Alguém"} começou a seguir você.`, "/profile");
      return { following: true };
    }),
  }),

  chat: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      const rows = await db.select().from(conversations).where(or(eq(conversations.buyerId, ctx.user.id), eq(conversations.sellerId, ctx.user.id))).orderBy(desc(conversations.updatedAt));
      const result = [];
      for (const conversation of rows) {
        const otherId = conversation.buyerId === ctx.user.id ? conversation.sellerId : conversation.buyerId;
        const other = await db.select({ user: users, profile: profiles }).from(users).leftJoin(profiles, eq(profiles.userId, users.id)).where(eq(users.id, otherId)).limit(1);
        const latest = await db.select().from(messages).where(eq(messages.conversationId, conversation.id)).orderBy(desc(messages.createdAt)).limit(1);
        result.push({ ...conversation, other: serializeUser(other[0]?.user, other[0]?.profile), latest: latest[0] || null });
      }
      return result;
    }),
    messages: protectedProcedure.input(idInput).query(async ({ input, ctx }) => {
      const db = await requireDb();
      const conversation = await db.select().from(conversations).where(and(eq(conversations.id, input.id), or(eq(conversations.buyerId, ctx.user.id), eq(conversations.sellerId, ctx.user.id)))).limit(1);
      if (!conversation[0]) throw new TRPCError({ code: "NOT_FOUND", message: "Conversa não encontrada" });
      await db.update(messages).set({ readAt: new Date() }).where(and(eq(messages.conversationId, input.id), sql`${messages.senderId} <> ${ctx.user.id}`, isNull(messages.readAt)));
      return db.select({ message: messages, sender: users }).from(messages).leftJoin(users, eq(users.id, messages.senderId)).where(eq(messages.conversationId, input.id)).orderBy(asc(messages.createdAt));
    }),
    start: protectedProcedure.input(z.object({ sellerId: z.number().int().positive(), listingId: z.number().int().positive().optional() })).mutation(async ({ input, ctx }) => {
      const db = await requireDb();
      const existing = await db.select().from(conversations).where(and(eq(conversations.buyerId, ctx.user.id), eq(conversations.sellerId, input.sellerId), input.listingId ? eq(conversations.listingId, input.listingId) : sql`1 = 1`)).limit(1);
      if (existing[0]) return { id: existing[0].id };
      const inserted = await db.insert(conversations).values({ buyerId: ctx.user.id, sellerId: input.sellerId, listingId: input.listingId ?? null }).returning({ id: conversations.id });
      return { id: Number(inserted[0].id) };
    }),
    send: protectedProcedure.input(z.object({ conversationId: z.number().int().positive(), body: z.string().trim().min(1).max(4000) })).mutation(async ({ input, ctx }) => {
      const db = await requireDb();
      const conversation = await db.select().from(conversations).where(and(eq(conversations.id, input.conversationId), or(eq(conversations.buyerId, ctx.user.id), eq(conversations.sellerId, ctx.user.id)))).limit(1);
      if (!conversation[0]) throw new TRPCError({ code: "FORBIDDEN", message: "Sem acesso à conversa" });
      await db.insert(messages).values({ conversationId: input.conversationId, senderId: ctx.user.id, body: input.body });
      await db.update(conversations).set({ updatedAt: new Date() }).where(eq(conversations.id, input.conversationId));
      const otherId = conversation[0].buyerId === ctx.user.id ? conversation[0].sellerId : conversation[0].buyerId;
      await createNotification(otherId, "message", "Nova mensagem", `${ctx.user.name || "Alguém"} enviou uma mensagem.`, "/chat");
      return { success: true };
    }),
  }),

  notifications: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      return db.select().from(notifications).where(eq(notifications.recipientId, ctx.user.id)).orderBy(desc(notifications.createdAt)).limit(30);
    }),
    markRead: protectedProcedure.input(idInput).mutation(async ({ input, ctx }) => {
      const db = await requireDb();
      await db.update(notifications).set({ isRead: true }).where(and(eq(notifications.id, input.id), eq(notifications.recipientId, ctx.user.id)));
      return { success: true };
    }),
  }),

  membership: router({
    plans: publicProcedure.query(async () => {
      await ensureMembershipPlans();
      const db = await requireDb();
      const rows = await db.select().from(membershipPlans).where(eq(membershipPlans.isActive, true)).orderBy(asc(membershipPlans.sortOrder));
      return rows.map(plan => ({ ...plan, benefits: JSON.parse(plan.benefits) as string[] }));
    }),
    current: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      const rows = await db.select({ subscription: subscriptions, plan: membershipPlans }).from(subscriptions)
        .innerJoin(membershipPlans, eq(membershipPlans.id, subscriptions.planId))
        .where(and(eq(subscriptions.userId, ctx.user.id), sql`${subscriptions.status} in ('pending', 'active')`))
        .orderBy(desc(subscriptions.createdAt)).limit(1);
      if (!rows[0]) return null;
      return { ...rows[0].subscription, plan: { ...rows[0].plan, benefits: JSON.parse(rows[0].plan.benefits) as string[] } };
    }),
    history: protectedProcedure.query(async ({ ctx }) => {
      const db = await requireDb();
      const rows = await db.select({ subscription: subscriptions, plan: membershipPlans }).from(subscriptions)
        .innerJoin(membershipPlans, eq(membershipPlans.id, subscriptions.planId))
        .where(eq(subscriptions.userId, ctx.user.id)).orderBy(desc(subscriptions.createdAt));
      return rows.map(row => ({ ...row.subscription, plan: { name: row.plan.name, billingInterval: row.plan.billingInterval } }));
    }),
    startCheckout: protectedProcedure.input(z.object({ planId: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      try {
        return await createMembershipCheckout(ctx.req, ctx.user, input.planId);
      } catch (error) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: error instanceof Error ? error.message : "Checkout indisponível nesta versão" });
      }
    }),
    cancel: protectedProcedure.mutation(async ({ ctx }) => {
      try {
        return await cancelMembershipSubscription(ctx.user.id);
      } catch (error) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: error instanceof Error ? error.message : "Cancelamento indisponível nesta versão" });
      }
    }),
  }),

  admin: router({
    summary: adminProcedure.query(async () => {
      const db = await requireDb();
      const [userCount, listingCount, postCount, pendingCount] = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(users),
        db.select({ count: sql<number>`count(*)` }).from(listings),
        db.select({ count: sql<number>`count(*)` }).from(posts),
        db.select({ count: sql<number>`count(*)` }).from(listings).where(eq(listings.status, "pending")),
      ]);
      return { users: Number(userCount[0]?.count || 0), listings: Number(listingCount[0]?.count || 0), posts: Number(postCount[0]?.count || 0), pending: Number(pendingCount[0]?.count || 0) };
    }),
    pendingListings: adminProcedure.query(async () => {
      const db = await requireDb();
      const rows = await db.select({ listing: listings, seller: users, profile: profiles }).from(listings)
        .leftJoin(users, eq(users.id, listings.sellerId)).leftJoin(profiles, eq(profiles.userId, listings.sellerId))
        .where(eq(listings.status, "pending")).orderBy(asc(listings.createdAt)).limit(50);
      return rows.map(row => ({ ...row.listing, seller: serializeUser(row.seller, row.profile) }));
    }),
    reviewListing: adminProcedure.input(z.object({ id: z.number().int().positive(), status: z.enum(["published", "rejected"]) })).mutation(async ({ input }) => {
      const db = await requireDb();
      await db.update(listings).set({ status: input.status }).where(eq(listings.id, input.id));
      return { success: true };
    }),
    membershipPlans: adminProcedure.query(async () => {
      await ensureMembershipPlans();
      const db = await requireDb();
      return db.select().from(membershipPlans).orderBy(asc(membershipPlans.sortOrder));
    }),
    updateMembershipPlan: adminProcedure.input(z.object({ id: z.number().int().positive(), price: z.number().nonnegative().nullable(), isActive: z.boolean() })).mutation(async ({ input }) => {
      const db = await requireDb();
      await db.update(membershipPlans).set({ price: input.price === null ? null : input.price.toFixed(2), isActive: input.isActive }).where(eq(membershipPlans.id, input.id));
      return { success: true };
    }),
  }),
});

export type AppRouter = typeof appRouter;
