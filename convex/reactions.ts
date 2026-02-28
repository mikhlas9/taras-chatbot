import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏"] as const;

/** Get reaction counts per message (array of { emoji, count }) and user's own reactions. No emoji as object keys (Convex field name rules). */
export const getForMessages = query({
  args: {
    messageIds: v.array(v.id("messages")),
    currentUserId: v.id("users"),
  },
  handler: async (ctx, { messageIds, currentUserId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { countsPerMessage: [], myReactionsPerMessage: [] };
    const all = await ctx.db.query("reactions").collect();
    const countsPerMessage: { messageId: string; items: { emoji: string; count: number }[] }[] = [];
    const myReactionsPerMessage: { messageId: string; emojis: string[] }[] = [];
    for (const id of messageIds) {
      const key = id as string;
      const countMap: Record<string, number> = {};
      const myEmojis: string[] = [];
      for (const r of all) {
        if (r.messageId !== id) continue;
        countMap[r.emoji] = (countMap[r.emoji] ?? 0) + 1;
        if (r.userId === currentUserId) myEmojis.push(r.emoji);
      }
      countsPerMessage.push({
        messageId: key,
        items: Object.entries(countMap).map(([emoji, count]) => ({ emoji, count })),
      });
      myReactionsPerMessage.push({ messageId: key, emojis: myEmojis });
    }
    return { countsPerMessage, myReactionsPerMessage };
  },
});

/** Set one reaction per message: add or replace. Click same emoji again to remove. */
export const toggle = mutation({
  args: {
    messageId: v.id("messages"),
    emoji: v.string(),
  },
  handler: async (ctx, { messageId, emoji }) => {
    if (!EMOJIS.includes(emoji as (typeof EMOJIS)[number])) return;
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) throw new Error("Current user not synced");
    const allOnMessage = await ctx.db
      .query("reactions")
      .withIndex("by_message", (q) => q.eq("messageId", messageId))
      .collect();
    const myReactionsOnMessage = allOnMessage.filter((r) => r.userId === me._id);
    const hadThisEmoji = myReactionsOnMessage.some((r) => r.emoji === emoji);
    for (const r of myReactionsOnMessage) {
      await ctx.db.delete(r._id);
    }
    if (!hadThisEmoji) {
      await ctx.db.insert("reactions", {
        messageId,
        userId: me._id,
        emoji,
      });
    }
  },
});
