import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUser, requireCurrentUser } from "./lib/auth";

/** Get pinned conversation IDs for the current user (for sorting chat list). */
export const getPinnedConversationIds = query({
  args: {},
  handler: async (ctx) => {
    const me = await getCurrentUser(ctx);
    if (!me) return [];
    const rows = await ctx.db
      .query("userConversationPrefs")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();
    return rows.map((r) => r.conversationId);
  },
});

/** Pin a conversation for the current user (show at top of chat list). */
export const pinConversation = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const me = await requireCurrentUser(ctx);
    const conv = await ctx.db.get(conversationId);
    if (!conv || !conv.participantIds.includes(me._id))
      throw new Error("Not a participant");
    const existing = await ctx.db
      .query("userConversationPrefs")
      .withIndex("by_user_conversation", (q) =>
        q.eq("userId", me._id).eq("conversationId", conversationId)
      )
      .unique();
    if (existing) return;
    await ctx.db.insert("userConversationPrefs", {
      userId: me._id,
      conversationId,
      pinnedAt: Date.now(),
    });
  },
});

/** Unpin a conversation for the current user. */
export const unpinConversation = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const me = await requireCurrentUser(ctx);
    const row = await ctx.db
      .query("userConversationPrefs")
      .withIndex("by_user_conversation", (q) =>
        q.eq("userId", me._id).eq("conversationId", conversationId)
      )
      .unique();
    if (row) await ctx.db.delete(row._id);
  },
});
