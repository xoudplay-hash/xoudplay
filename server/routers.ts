import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { createHash, randomInt, randomUUID } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { ENV } from "./_core/env";
import { getSessionCookieOptions } from "./_core/cookies";
import { accountActionPageUrl, isEmailDeliveryConfigured, sendAccountEmail } from "./_core/email";
import { clearLocalAuthAttempts, consumeLocalAuthAttempt, hashPassword, verifyPassword } from "./_core/localAuth";
import { sdk } from "./_core/sdk";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { systemRouter } from "./_core/systemRouter";
import {
  applySeller,
  confirmLocalGuardianConsent,
  confirmLocalUserEmail,
  consumeAccountActionToken,
  createAccountActionToken,
  createLocalUser,
  adminGrantInfluencer,
  adminGrantOfficialBadge,
  adminRevokeInfluencer,
  adminRevokeOfficialBadge,
  createPost,
  createProduct,
  addShoppingCartItem,
  getShoppingCart,
  removeShoppingCartItem,
  updateShoppingCartItem,
  getAdminStats,
  getAdminReports,
  reviewReport,
  getIdentityDashboard,
  getMonthlyRankings,
  getLocalUserByEmail,
  getValidAccountActionToken,
  getKobbiCoinWallet,
  getProductById,
  getPublicProfileByUsername,
  getSellerProfileByUserId,
  getSellerStats,
  equipIdentityFrame,
  listIdentityFrames,
  listProfileIcons,
  listRewardProducts,
  listSubscriptionPlans,
  listCategories,
  listPosts,
  listProducts,
  redeemKobbiCoins,
  resetLocalUserPassword,
  toggleFavorite,
  togglePostReaction,
  createPostComment,
  createRepost,
  listProfilePosts,
  listPostComments,
  toggleCommentLike,
  listConversations,
  listConversationMessages,
  toggleSavedPost,
  sharePost,
  getNotifications,
  markAllNotificationsRead,
  getAccountNotificationPreferences,
  updateAccountNotificationPreferences,
  sendMessage,
  blockUser,
  unblockUser,
  reportUser,
  toggleFollow,
  togglePostLike,
  touchLocalUserSignIn,
  updateProfile,
  uploadPostMedia,
  uploadProfileImage,
} from "./db";

type AccountTokenPurpose = "email_verification" | "guardian_consent" | "password_reset";

function hashAccountToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function sendAccountAction(input: { userId: number; purpose: AccountTokenPurpose; recipientEmail: string; path: "/verify-email" | "/parental-consent" | "/reset-password"; subject: string; heading: string; explanation: string; buttonLabel: string; expiresInMs: number }) {
  const rawToken = randomInt(0, 100_000_000).toString().padStart(8, "0");
  await createAccountActionToken({ userId: input.userId, purpose: input.purpose, recipientEmail: input.recipientEmail, tokenHash: hashAccountToken(rawToken), expiresAt: new Date(Date.now() + input.expiresInMs) });
  await sendAccountEmail({ to: input.recipientEmail, subject: input.subject, heading: input.heading, explanation: input.explanation, buttonLabel: input.buttonLabel, actionUrl: accountActionPageUrl(input.path), code: rawToken });
}

function parseBirthDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

function isUnder18(birthDate: Date) {
  const today = new Date();
  const cutoff = new Date(Date.UTC(today.getUTCFullYear() - 18, today.getUTCMonth(), today.getUTCDate()));
  return birthDate > cutoff;
}

function enforceActionCodeRateLimit(req: { ip?: string; socket: { remoteAddress?: string } }) {
  const rateKey = req.ip || req.socket.remoteAddress || "unknown";
  if (!consumeLocalAuthAttempt(rateKey)) {
    throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas de código. Aguarde 15 minutos e tente novamente." });
  }
}

const sellerProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user.role !== "seller") {
    throw new TRPCError({ code: "FORBIDDEN", message: "A conta ainda não está habilitada para vender." });
  }
  const seller = await getSellerProfileByUserId(ctx.user.id);
  if (!seller || seller.verificationStatus !== "approved" || seller.accountStatus !== "active") {
    throw new TRPCError({ code: "FORBIDDEN", message: "A verificação do vendedor ainda não foi aprovada." });
  }
  return next({ ctx: { ...ctx, seller } });
});

const productInput = z.object({
  name: z.string().trim().min(3).max(180),
  game: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  rarity: z.string().trim().max(80).optional(),
  price: z.string().regex(/^\d{1,8}(\.\d{1,2})?$/, "Preço inválido."),
  description: z.string().trim().min(10).max(5000),
  stock: z.number().int().min(1).max(9999),
  coverUrl: z.string().url().optional(),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    configuration: publicProcedure.query(() => ({ emailDeliveryReady: isEmailDeliveryConfigured() })),
    me: publicProcedure.query(({ ctx }) => {
      if (!ctx.user) return null;
      return {
        id: ctx.user.id,
        openId: ctx.user.openId,
        name: ctx.user.name,
        email: ctx.user.email,
        loginMethod: ctx.user.loginMethod,
        role: ctx.user.role,
        accountStatus: ctx.user.accountStatus,
        emailVerifiedAt: ctx.user.emailVerifiedAt,
        createdAt: ctx.user.createdAt,
        updatedAt: ctx.user.updatedAt,
        lastSignedIn: ctx.user.lastSignedIn,
      };
    }),
    register: publicProcedure.input(z.object({
      name: z.string().trim().min(2, "Informe seu nome.").max(120),
      email: z.string().trim().email("Informe um email válido.").max(320).transform(value => value.toLowerCase()),
      password: z.string().min(12, "Use pelo menos 12 caracteres.").max(128),
      birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe sua data de nascimento."),
      guardianEmail: z.string().trim().email("Informe um email válido para o responsável.").max(320).transform(value => value.toLowerCase()).optional(),
    })).mutation(async ({ ctx, input }) => {
      const rateKey = ctx.req.ip || ctx.req.socket.remoteAddress || "unknown";
      if (!consumeLocalAuthAttempt(rateKey)) {
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas. Aguarde 15 minutos e tente novamente." });
      }
      if (!isEmailDeliveryConfigured()) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "O envio de email ainda não está configurado. Configure RESEND_API_KEY, EMAIL_FROM e APP_BASE_URL no .env." });
      }
      const birthDate = parseBirthDate(input.birthDate);
      if (!birthDate) throw new TRPCError({ code: "BAD_REQUEST", message: "Data de nascimento inválida." });
      const isMinor = isUnder18(birthDate);
      const guardianEmail = isMinor ? (input.guardianEmail ?? null) : null;
      if (isMinor && !guardianEmail) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Menores de 18 anos precisam do email de um responsável." });
      }
      if (isMinor && guardianEmail === input.email) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Use o email do responsável, diferente do email da criança." });
      }
      if (await getLocalUserByEmail(input.email)) {
        throw new TRPCError({ code: "CONFLICT", message: "Já existe uma conta com este email." });
      }
      let user: Awaited<ReturnType<typeof createLocalUser>>;
      try {
        user = await createLocalUser({
          openId: `local_${randomUUID().replace(/-/g, "")}`,
          name: input.name,
          email: input.email,
          passwordHash: await hashPassword(input.password),
          birthDate,
          guardianEmail,
        });
      } catch (error) {
        if ((error as { code?: string })?.code === "ER_DUP_ENTRY") {
          throw new TRPCError({ code: "CONFLICT", message: "Já existe uma conta com este email." });
        }
        throw error;
      }
      if (!user) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Não foi possível criar sua conta." });
      try {
        await sendAccountAction({ userId: user.id, purpose: "email_verification", path: "/verify-email", recipientEmail: input.email, subject: "Confirme seu email da XOUD PLAY", heading: "Confirme seu email", explanation: "Confirme seu endereço de email para ativar sua conta XOUD PLAY.", buttonLabel: "Confirmar meu email", expiresInMs: 24 * 60 * 60 * 1000 });
        if (isMinor && guardianEmail) {
          await sendAccountAction({ userId: user.id, purpose: "guardian_consent", path: "/parental-consent", recipientEmail: guardianEmail, subject: "Confirmação de conta infantil da XOUD PLAY", heading: "Confirme a autorização", explanation: "Uma conta de menor de 18 anos foi cadastrada com este email como contato do responsável. Se você é responsável legal, confirme a autorização para ativar a conta.", buttonLabel: "Confirmar autorização", expiresInMs: 48 * 60 * 60 * 1000 });
        }
      } catch {
        throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "A conta ficou pendente, mas não foi possível enviar os emails. Tente reenviar a confirmação." });
      }
      return { success: true, needsGuardianConsent: isMinor } as const;
    }),
    login: publicProcedure.input(z.object({
      email: z.string().trim().email("Informe um email válido.").max(320).transform(value => value.toLowerCase()),
      password: z.string().min(1).max(128),
    })).mutation(async ({ ctx, input }) => {
      const rateKey = ctx.req.ip || ctx.req.socket.remoteAddress || "unknown";
      if (!consumeLocalAuthAttempt(rateKey)) {
        throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas. Aguarde 15 minutos e tente novamente." });
      }
      const user = await getLocalUserByEmail(input.email);
      const validPassword = await verifyPassword(input.password, user?.passwordHash);
      if (!user || !user.passwordHash || !validPassword) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Email ou senha inválidos." });
      }
      if (!user.emailVerifiedAt) throw new TRPCError({ code: "FORBIDDEN", message: "Confirme seu email antes de entrar. Se o email não chegou, peça um novo link de confirmação." });
      if (user.guardianEmail && !user.parentalConsentAt) throw new TRPCError({ code: "FORBIDDEN", message: "A conta está aguardando a confirmação do responsável." });
      if (user.accountStatus !== "active") throw new TRPCError({ code: "FORBIDDEN", message: "Esta conta não pode entrar no momento." });
      await touchLocalUserSignIn(user.id);
      clearLocalAuthAttempts(rateKey);
      const token = await sdk.signSession({ openId: user.openId, appId: ENV.appId || "xoud-play-local", name: user.name ?? "", authVersion: user.authVersion }, { expiresInMs: ONE_YEAR_MS });
      ctx.res.cookie(COOKIE_NAME, token, { ...getSessionCookieOptions(ctx.req), maxAge: ONE_YEAR_MS });
      if (user.email && isEmailDeliveryConfigured()) {
        try {
          await sendAccountEmail({ to: user.email, subject: "Novo acesso à sua conta XOUD PLAY", heading: "Novo acesso detectado", explanation: `Sua conta foi acessada em ${new Date().toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Sao_Paulo" })}. Se não foi você, inicie agora a recuperação da senha.`, buttonLabel: "Proteger minha conta", actionUrl: accountActionPageUrl("/forgot-password") });
        } catch (error) {
          console.warn("[Email] Could not send login alert.", error instanceof Error ? error.message : "unknown error");
        }
      }
      return { success: true } as const;
    }),
    resendVerification: publicProcedure.input(z.object({ email: z.string().trim().email().max(320).transform(value => value.toLowerCase()) })).mutation(async ({ ctx, input }) => {
      const rateKey = ctx.req.ip || ctx.req.socket.remoteAddress || "unknown";
      if (!consumeLocalAuthAttempt(rateKey)) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas. Aguarde e tente novamente." });
      if (!isEmailDeliveryConfigured()) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "O envio de email ainda não está configurado no servidor." });
      const user = await getLocalUserByEmail(input.email);
      if (user && !user.emailVerifiedAt) {
        await sendAccountAction({ userId: user.id, purpose: "email_verification", path: "/verify-email", recipientEmail: input.email, subject: "Confirme seu email da XOUD PLAY", heading: "Confirme seu email", explanation: "Confirme seu endereço de email para ativar sua conta XOUD PLAY.", buttonLabel: "Confirmar meu email", expiresInMs: 24 * 60 * 60 * 1000 });
        if (user.guardianEmail && !user.parentalConsentAt) await sendAccountAction({ userId: user.id, purpose: "guardian_consent", path: "/parental-consent", recipientEmail: user.guardianEmail, subject: "Confirmação de conta infantil da XOUD PLAY", heading: "Confirme a autorização", explanation: "Uma conta de menor de 18 anos está aguardando a autorização de um responsável legal.", buttonLabel: "Confirmar autorização", expiresInMs: 48 * 60 * 60 * 1000 });
      }
      return { success: true } as const;
    }),
    verifyEmail: publicProcedure.input(z.object({ token: z.string().regex(/^\d{8}$/) })).mutation(async ({ ctx, input }) => {
      enforceActionCodeRateLimit(ctx.req);
      const action = await getValidAccountActionToken(hashAccountToken(input.token), "email_verification");
      if (!action) throw new TRPCError({ code: "BAD_REQUEST", message: "Este link expirou ou já foi usado. Peça um novo email de confirmação." });
      const result = await confirmLocalUserEmail(action.userId);
      await consumeAccountActionToken(action.id);
      return { success: true, ...result } as const;
    }),
    confirmGuardian: publicProcedure.input(z.object({ token: z.string().regex(/^\d{8}$/) })).mutation(async ({ ctx, input }) => {
      enforceActionCodeRateLimit(ctx.req);
      const action = await getValidAccountActionToken(hashAccountToken(input.token), "guardian_consent");
      if (!action) throw new TRPCError({ code: "BAD_REQUEST", message: "Este link expirou ou já foi usado. Peça um novo email de confirmação." });
      const result = await confirmLocalGuardianConsent(action.userId, action.recipientEmail);
      if (!result.matched) throw new TRPCError({ code: "BAD_REQUEST", message: "Não foi possível confirmar esta autorização." });
      await consumeAccountActionToken(action.id);
      return { success: true, accountReady: result.accountReady } as const;
    }),
    requestPasswordReset: publicProcedure.input(z.object({ email: z.string().trim().email().max(320).transform(value => value.toLowerCase()) })).mutation(async ({ ctx, input }) => {
      const rateKey = ctx.req.ip || ctx.req.socket.remoteAddress || "unknown";
      if (!consumeLocalAuthAttempt(rateKey)) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Muitas tentativas. Aguarde e tente novamente." });
      if (!isEmailDeliveryConfigured()) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "O envio de email ainda não está configurado no servidor." });
      const user = await getLocalUserByEmail(input.email);
      if (user && user.accountStatus === "active" && user.emailVerifiedAt) {
        await sendAccountAction({ userId: user.id, purpose: "password_reset", path: "/reset-password", recipientEmail: input.email, subject: "Recupere sua conta XOUD PLAY", heading: "Redefina sua senha", explanation: "Recebemos um pedido para recuperar sua conta XOUD PLAY. Se foi você, escolha uma nova senha.", buttonLabel: "Criar nova senha", expiresInMs: 60 * 60 * 1000 });
      }
      return { success: true } as const;
    }),
    resetPassword: publicProcedure.input(z.object({ token: z.string().regex(/^\d{8}$/), password: z.string().min(12, "Use pelo menos 12 caracteres.").max(128) })).mutation(async ({ ctx, input }) => {
      enforceActionCodeRateLimit(ctx.req);
      const action = await getValidAccountActionToken(hashAccountToken(input.token), "password_reset");
      if (!action) throw new TRPCError({ code: "BAD_REQUEST", message: "Este link expirou ou já foi usado. Peça uma nova recuperação de conta." });
      const user = await getLocalUserByEmail(action.recipientEmail);
      if (!user || user.id !== action.userId || user.accountStatus !== "active") throw new TRPCError({ code: "BAD_REQUEST", message: "Este link não pode ser usado para esta conta." });
      await resetLocalUserPassword(user.id, await hashPassword(input.password));
      await consumeAccountActionToken(action.id);
      return { success: true } as const;
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  catalog: router({
    categories: publicProcedure.query(() => listCategories()),
    list: publicProcedure.input(z.object({
      search: z.string().trim().max(100).optional(),
      game: z.string().trim().max(120).optional(),
      category: z.string().trim().max(80).optional(),
      sellerId: z.number().int().positive().optional(),
      limit: z.number().int().min(1).max(50).default(12),
      offset: z.number().int().min(0).default(0),
    }).optional()).query(({ input }) => listProducts({ ...(input ?? {}), limit: input?.limit ?? 12, offset: input?.offset ?? 0 })),
    get: publicProcedure.input(z.object({ id: z.number().int().positive() })).query(({ input }) => getProductById(input.id)),
  }),
  posts: router({
    list: publicProcedure.input(z.object({ limit: z.number().int().min(1).max(50).default(20), offset: z.number().int().min(0).default(0), followingOnly: z.boolean().default(false) }).optional()).query(({ ctx, input }) => listPosts(input?.limit ?? 20, input?.offset ?? 0, ctx.user?.id, input?.followingOnly ?? false)),
    create: protectedProcedure.input(z.object({ body: z.string().trim().max(2000).transform(value => value || "Compartilhou uma mídia com a comunidade XOUD PLAY."), mediaUrl: z.string().url().optional(), mediaType: z.enum(["image", "video"]).optional() })).mutation(({ ctx, input }) => createPost({ authorId: ctx.user.id, ...input })),
    uploadMedia: protectedProcedure.input(z.object({ dataBase64: z.string().min(100).max(42_000_000), contentType: z.string().min(1).max(50) })).mutation(({ ctx, input }) => uploadPostMedia({ userId: ctx.user.id, ...input })),
    like: protectedProcedure.input(z.object({ postId: z.number().int().positive() })).mutation(({ ctx, input }) => togglePostLike(ctx.user.id, input.postId)),
    react: protectedProcedure.input(z.object({ postId: z.number().int().positive(), reaction: z.enum(["like", "love", "haha", "wow", "sad", "angry", "gamer", "kobbi"]) })).mutation(({ ctx, input }) => togglePostReaction(ctx.user.id, input.postId, input.reaction)),
    comments: publicProcedure.input(z.object({ postId: z.number().int().positive() })).query(({ ctx, input }) => listPostComments(input.postId, ctx.user?.id)),
    comment: protectedProcedure.input(z.object({ postId: z.number().int().positive(), parentCommentId: z.number().int().positive().optional(), body: z.string().trim().min(1).max(1000) })).mutation(({ ctx, input }) => createPostComment({ userId: ctx.user.id, ...input })),
    commentLike: protectedProcedure.input(z.object({ commentId: z.number().int().positive() })).mutation(({ ctx, input }) => toggleCommentLike(ctx.user.id, input.commentId)),
    save: protectedProcedure.input(z.object({ postId: z.number().int().positive() })).mutation(({ ctx, input }) => toggleSavedPost(ctx.user.id, input.postId)),
    share: protectedProcedure.input(z.object({ postId: z.number().int().positive() })).mutation(({ ctx, input }) => sharePost(ctx.user.id, input.postId)),
    repost: protectedProcedure.input(z.object({ postId: z.number().int().positive(), caption: z.string().trim().max(1000).optional() })).mutation(({ ctx, input }) => createRepost({ authorId: ctx.user.id, ...input })),
  }),
  marketplace: router({
    cart: protectedProcedure.query(({ ctx }) => getShoppingCart(ctx.user.id)),
    addToCart: protectedProcedure.input(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(99).default(1) })).mutation(({ ctx, input }) => addShoppingCartItem({ userId: ctx.user.id, ...input })),
    removeFromCart: protectedProcedure.input(z.object({ cartItemId: z.number().int().positive() })).mutation(({ ctx, input }) => removeShoppingCartItem({ userId: ctx.user.id, ...input })),
    updateCartItem: protectedProcedure.input(z.object({ cartItemId: z.number().int().positive(), quantity: z.number().int().min(1).max(99) })).mutation(({ ctx, input }) => updateShoppingCartItem({ userId: ctx.user.id, ...input })),
    favorite: protectedProcedure.input(z.object({ productId: z.number().int().positive() })).mutation(({ ctx, input }) => toggleFavorite(ctx.user.id, input.productId)),
  }),
  profile: router({
    public: publicProcedure.input(z.object({ username: z.string().trim().min(3).max(32) })).query(async ({ ctx, input }) => { const profile = await getPublicProfileByUsername(input.username.toLowerCase(), ctx.user?.id); return profile ? { ...profile, posts: await listProfilePosts(profile.userId) } : profile; }),
    mine: protectedProcedure.query(({ ctx }) => getIdentityDashboard(ctx.user.id)),
    icons: protectedProcedure.query(() => listProfileIcons()),
    update: protectedProcedure.input(z.object({ username: z.string().trim().min(3).max(32).optional(), displayName: z.string().trim().min(1).max(120).optional(), iconKey: z.string().trim().max(80).optional(), bio: z.string().max(500).optional(), websiteUrl: z.string().max(255).optional(), avatarUrl: z.string().url().optional(), coverUrl: z.string().url().optional() })).mutation(({ ctx, input }) => updateProfile({ userId: ctx.user.id, ...input })),
    uploadImage: protectedProcedure.input(z.object({ kind: z.enum(["avatar", "cover"]), dataBase64: z.string().min(100).max(7_000_000), contentType: z.string().min(1).max(50) })).mutation(({ ctx, input }) => uploadProfileImage({ userId: ctx.user.id, ...input })),
    follow: protectedProcedure.input(z.object({ userId: z.number().int().positive() })).mutation(({ ctx, input }) => toggleFollow(ctx.user.id, input.userId)),
  }),
  identity: router({
    frames: protectedProcedure.query(({ ctx }) => listIdentityFrames(ctx.user.id)),
    equipFrame: protectedProcedure.input(z.object({ frameId: z.number().int().positive() })).mutation(({ ctx, input }) => equipIdentityFrame(ctx.user.id, input.frameId)),
    plans: publicProcedure.query(() => listSubscriptionPlans()),
    rankings: publicProcedure.query(() => getMonthlyRankings()),
  }),
  wallet: router({
    summary: protectedProcedure.query(({ ctx }) => getKobbiCoinWallet(ctx.user.id)),
    rewards: protectedProcedure.query(() => listRewardProducts()),
    redeem: protectedProcedure.input(z.object({ rewardProductId: z.number().int().positive(), idempotencyKey: z.string().trim().min(16).max(180) })).mutation(({ ctx, input }) => redeemKobbiCoins({ userId: ctx.user.id, ...input })),
  }),
  notifications: router({
    list: protectedProcedure.query(({ ctx }) => getNotifications(ctx.user.id)),
    markAllRead: protectedProcedure.mutation(({ ctx }) => markAllNotificationsRead(ctx.user.id)),
    preferences: protectedProcedure.query(({ ctx }) => getAccountNotificationPreferences(ctx.user.id)),
    updatePreferences: protectedProcedure.input(z.object({ accountNotifications: z.boolean(), communityUpdates: z.boolean() })).mutation(({ ctx, input }) => updateAccountNotificationPreferences(ctx.user.id, input)),
  }),
  messages: router({
    conversations: protectedProcedure.query(({ ctx }) => listConversations(ctx.user.id)),
    conversation: protectedProcedure.input(z.object({ conversationId: z.number().int().positive() })).query(({ ctx, input }) => listConversationMessages(ctx.user.id, input.conversationId)),
    send: protectedProcedure.input(z.object({ recipientId: z.number().int().positive(), body: z.string().trim().min(1).max(2000) })).mutation(({ ctx, input }) => sendMessage({ senderId: ctx.user.id, ...input })),
    block: protectedProcedure.input(z.object({ userId: z.number().int().positive(), blocked: z.boolean() })).mutation(({ ctx, input }) => input.blocked ? blockUser(ctx.user.id, input.userId) : unblockUser(ctx.user.id, input.userId)),
    report: protectedProcedure.input(z.object({ userId: z.number().int().positive(), reason: z.enum(["harassment", "spam", "fraud", "inappropriate", "other"]), details: z.string().trim().max(1000).optional() })).mutation(({ ctx, input }) => reportUser(ctx.user.id, input.userId, input.reason, input.details)),
  }),
  seller: router({
    status: protectedProcedure.query(({ ctx }) => getSellerProfileByUserId(ctx.user.id)),
    submitVerification: protectedProcedure.input(z.object({ legalName: z.string().trim().min(3).max(180), birthDate: z.string().datetime(), cpfLast4: z.string().regex(/^\d{4}$/) })).mutation(async ({ ctx, input }) => {
      const birthDate = new Date(input.birthDate);
      const age = Math.floor((Date.now() - birthDate.getTime()) / 31_557_600_000);
      if (age < 18) throw new TRPCError({ code: "BAD_REQUEST", message: "Vendedores precisam ter 18 anos ou mais." });
      return applySeller({ userId: ctx.user.id, legalName: input.legalName, birthDate, cpfLast4: input.cpfLast4 });
    }),
    dashboard: protectedProcedure.query(async ({ ctx }) => ({ seller: await getSellerProfileByUserId(ctx.user.id), stats: await getSellerStats(ctx.user.id) })),
    createProduct: sellerProcedure.input(productInput).mutation(({ ctx, input }) => createProduct({ sellerId: ctx.user.id, ...input })),
  }),
  admin: router({
    dashboard: adminProcedure.query(() => getAdminStats()),
    reports: adminProcedure.query(() => getAdminReports()),
    reviewReport: adminProcedure.input(z.object({ reportId: z.number().int().positive(), status: z.enum(["under_review", "resolved", "dismissed"]), reason: z.string().trim().max(1000).optional() })).mutation(({ ctx, input }) => reviewReport({ actorId: ctx.user.id, ...input })),
    grantInfluencer: adminProcedure.input(z.object({ userId: z.number().int().positive(), category: z.string().trim().min(2).max(50).default("official") })).mutation(({ ctx, input }) => adminGrantInfluencer({ actorId: ctx.user.id, ...input })),
    revokeInfluencer: adminProcedure.input(z.object({ userId: z.number().int().positive() })).mutation(({ ctx, input }) => adminRevokeInfluencer(ctx.user.id, input.userId)),
    grantOfficialBadge: adminProcedure.input(z.object({ userId: z.number().int().positive(), category: z.enum(["influencer", "company"]), label: z.string().trim().min(3).max(120) })).mutation(({ ctx, input }) => adminGrantOfficialBadge({ actorId: ctx.user.id, ...input })),
    revokeOfficialBadge: adminProcedure.input(z.object({ userId: z.number().int().positive(), category: z.enum(["influencer", "company"]) })).mutation(({ ctx, input }) => adminRevokeOfficialBadge({ actorId: ctx.user.id, ...input })),
  }),
});

export type AppRouter = typeof appRouter;
