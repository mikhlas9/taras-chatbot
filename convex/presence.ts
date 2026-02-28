import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const ONLINE_MS = 90_000; // 90 seconds

/** Heartbeat: mark current user as online. Call periodically (e.g. every 30s). */
export const heartbeat = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) return;
    const existing = await ctx.db
      .query("presence")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .unique();
    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { lastSeenAt: now });
    } else {
      await ctx.db.insert("presence", { userId: me._id, lastSeenAt: now });
    }
  },
});

/** List user IDs currently considered online. */
export const listOnlineUserIds = query({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - ONLINE_MS;
    const all = await ctx.db.query("presence").collect();
    return all.filter((p) => p.lastSeenAt >= cutoff).map((p) => p.userId);
  },
});

/** Get lastSeenAt for given user IDs (for "Last seen" in chat header). */
export const getLastSeenForUsers = query({
  args: { userIds: v.array(v.id("users")) },
  handler: async (ctx, { userIds }) => {
    const result: Record<string, number> = {};
    for (const userId of userIds) {
      const row = await ctx.db
        .query("presence")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .unique();
      if (row) result[userId] = row.lastSeenAt;
    }
    return result;
  },
});
