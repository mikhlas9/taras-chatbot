import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const TYPING_TIMEOUT_MS = 2_000;

/** Set typing state for current user in a conversation. */
export const set = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) return;
    const now = Date.now();
    const existing = await ctx.db
      .query("typing")
      .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
      .collect();
    const myEntry = existing.find((e) => e.userId === me._id);
    if (myEntry) {
      await ctx.db.patch(myEntry._id, { updatedAt: now });
    } else {
      await ctx.db.insert("typing", {
        conversationId,
        userId: me._id,
        updatedAt: now,
      });
    }
    // Remove stale typing (older than TYPING_TIMEOUT_MS)
    for (const e of existing) {
      if (e.updatedAt < now - TYPING_TIMEOUT_MS) {
        await ctx.db.delete(e._id);
      }
    }
  },
});

/** Clear typing for current user in a conversation (e.g. on send). */
export const clear = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) return;
    const entries = await ctx.db
      .query("typing")
      .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
      .collect();
    for (const e of entries) {
      if (e.userId === me._id) await ctx.db.delete(e._id);
    }
  },
});

/** Get typing users in a conversation (real-time). Stale entries filtered by updatedAt. */
export const getForConversation = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const cutoff = Date.now() - TYPING_TIMEOUT_MS;
    const entries = await ctx.db
      .query("typing")
      .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
      .collect();
    const active = entries.filter((e) => e.updatedAt >= cutoff);
    return active.map((e) => e.userId);
  },
});
