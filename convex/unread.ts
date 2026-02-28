import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/** Unread counts per conversation for current user (for sidebar badges). */
export const getCountsForUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) return [];
    const rows = await ctx.db
      .query("unread")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();
    return rows.map((r) => ({ conversationId: r.conversationId, count: r.count }));
  },
});

/** Mark conversation as read for current user (clear badge). */
export const markRead = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) return;
    const row = await ctx.db
      .query("unread")
      .withIndex("by_conversation_user", (q) =>
        q.eq("conversationId", conversationId).eq("userId", me._id)
      )
      .unique();
    if (row) {
      await ctx.db.patch(row._id, { count: 0, lastReadAt: Date.now() });
    } else {
      await ctx.db.insert("unread", {
        conversationId,
        userId: me._id,
        count: 0,
        lastReadAt: Date.now(),
      });
    }
  },
});

/** Get lastReadAt for each participant in a conversation (for read receipts / blue ticks). */
export const getLastReadForConversation = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return {};
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) return {};
    const conv = await ctx.db.get(conversationId);
    if (!conv || !conv.participantIds.includes(me._id)) return {};
    const rows = await ctx.db
      .query("unread")
      .withIndex("by_conversation_user", (q) =>
        q.eq("conversationId", conversationId)
      )
      .collect();
    const map: Record<string, number> = {};
    for (const r of rows) {
      if (r.lastReadAt != null) map[r.userId] = r.lastReadAt;
    }
    return map;
  },
});
