import type { QueryCtx, MutationCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

export type ConvexCtx = QueryCtx | MutationCtx;

/**
 * Get the current authenticated user's Convex document, or null if not signed in / not synced.
 * Use in queries and mutations to avoid repeating auth + by_clerk_id lookup.
 */
export async function getCurrentUser(ctx: ConvexCtx): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .unique();
}

/** Require current user; throws if not authenticated or not synced. */
export async function requireCurrentUser(ctx: ConvexCtx): Promise<Doc<"users">> {
  const me = await getCurrentUser(ctx);
  if (!me) throw new Error("Not authenticated");
  return me;
}
