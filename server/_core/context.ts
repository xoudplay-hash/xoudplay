import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { createClient } from "@supabase/supabase-js";
import type { User } from "../../drizzle/schema";
import * as db from "../db";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  try {
    const token = opts.req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
    if (token && supabaseUrl && supabaseAnonKey) {
      const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data, error } = await supabase.auth.getUser(token);
      if (error) throw error;
      if (data.user) {
        await db.upsertUser({
          openId: data.user.id,
          authUserId: data.user.id,
          name: data.user.user_metadata?.name ?? data.user.user_metadata?.full_name ?? data.user.email ?? null,
          email: data.user.email ?? null,
          loginMethod: data.user.app_metadata?.provider ?? "email",
          lastSignedIn: new Date(),
        });
        user = (await db.getUserByAuthUserId(data.user.id)) ?? null;
        if (user) await db.ensureProfile(user.id, user.name);
      }
    }
  } catch (error) {
    // Authentication is optional for public procedures.
    if (process.env.NODE_ENV !== "production") console.warn("[Auth] Supabase session rejected:", error instanceof Error ? error.message : "unknown error");
    user = null;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
