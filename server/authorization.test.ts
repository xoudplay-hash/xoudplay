import { describe, expect, it } from "vitest";
import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

type TestUser = NonNullable<TrpcContext["user"]>;

function contextFor(user: TestUser | null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

const baseUser: TestUser = {
  id: 7,
  openId: "kobbibox-test-user",
  email: "user@kobbibox.test",
  name: "XOUD PLAY Tester",
  loginMethod: "test",
  role: "user",
  accountStatus: "active",
  emailVerifiedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

describe("XOUD PLAY backend authorization", () => {
  it("blocks product creation for a regular client before touching the database", async () => {
    const caller = appRouter.createCaller(contextFor(baseUser));
    await expect(caller.seller.createProduct({
      name: "Pet de teste",
      game: "Adopt Me!",
      category: "Pets",
      price: "10.00",
      description: "Item usado apenas para validar a proteção de rota.",
      stock: 1,
    })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("blocks administrative statistics for non-admin roles", async () => {
    const caller = appRouter.createCaller(contextFor({ ...baseUser, role: "seller" }));
    await expect(caller.admin.dashboard()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects seller verification applications from users under 18", async () => {
    const caller = appRouter.createCaller(contextFor(baseUser));
    const underageDate = new Date();
    underageDate.setFullYear(underageDate.getFullYear() - 17);
    await expect(caller.seller.submitVerification({
      legalName: "Pessoa Menor",
      birthDate: underageDate.toISOString(),
      cpfLast4: "1234",
    })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("allows the protected admin procedure to use the server-side admin role", async () => {
    const caller = appRouter.createCaller(contextFor({ ...baseUser, role: "admin" }));
    await expect(caller.admin.dashboard()).resolves.toMatchObject({
      users: expect.any(Number),
      sellersPending: expect.any(Number),
      productsReview: expect.any(Number),
      reportsOpen: expect.any(Number),
    });
  });

  it("requires authentication for comment likes", async () => {
    const caller = appRouter.createCaller(contextFor(null));
    await expect(caller.posts.commentLike({ commentId: 1 })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("requires authentication before listing private conversations", async () => {
    const caller = appRouter.createCaller(contextFor(null));
    await expect(caller.messages.conversations()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
