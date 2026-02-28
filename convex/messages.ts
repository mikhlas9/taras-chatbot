import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/** List messages for a conversation (real-time via subscription). */
export const list = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const conv = await ctx.db.get(conversationId);
    if (!conv) return [];
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me || !conv.participantIds.includes(me._id)) return [];
    return await ctx.db
      .query("messages")
      .withIndex("by_conversation_created", (q) =>
        q.eq("conversationId", conversationId)
      )
      .order("asc")
      .collect();
  },
});

/** Send a message and bump unread for other participants. */
export const send = mutation({
  args: {
    conversationId: v.id("conversations"),
    content: v.string(),
  },
  handler: async (ctx, { conversationId, content }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) throw new Error("Current user not synced");
    const conv = await ctx.db.get(conversationId);
    if (!conv || !conv.participantIds.includes(me._id))
      throw new Error("Conversation not found or access denied");
    const trimmed = content.trim();
    if (!trimmed) throw new Error("Message cannot be empty");
    const messageId = await ctx.db.insert("messages", {
      conversationId,
      senderId: me._id,
      content: trimmed,
      deleted: false,
      createdAt: Date.now(),
    });
    // Increment unread for other participants
    for (const userId of conv.participantIds) {
      if (userId === me._id) continue;
      const existing = await ctx.db
        .query("unread")
        .withIndex("by_conversation_user", (q) =>
          q.eq("conversationId", conversationId).eq("userId", userId)
        )
        .unique();
      if (existing) {
        await ctx.db.patch(existing._id, { count: existing.count + 1 });
      } else {
        await ctx.db.insert("unread", {
          conversationId,
          userId,
          count: 1,
        });
      }
    }
    return messageId;
  },
});

/** Soft-delete own message. Shows "This message was deleted" for everyone. */
export const deleteMessage = mutation({
  args: { messageId: v.id("messages") },
  handler: async (ctx, { messageId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) throw new Error("Current user not synced");
    const msg = await ctx.db.get(messageId);
    if (!msg) throw new Error("Message not found");
    if (msg.senderId !== me._id) throw new Error("Can only delete your own messages");
    await ctx.db.patch(messageId, { deleted: true, content: "" });
  },
});

/** Pin or unpin a message in the conversation (one pinned message per conversation). */
export const pinMessage = mutation({
  args: { messageId: v.id("messages") },
  handler: async (ctx, { messageId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) throw new Error("Current user not synced");
    const msg = await ctx.db.get(messageId);
    if (!msg) throw new Error("Message not found");
    const conv = await ctx.db.get(msg.conversationId);
    if (!conv || !conv.participantIds.includes(me._id))
      throw new Error("Not a participant");
    const currentPinned = conv.pinnedMessageId;
    if (currentPinned === messageId) {
      await ctx.db.patch(msg.conversationId, { pinnedMessageId: undefined });
    } else {
      await ctx.db.patch(msg.conversationId, { pinnedMessageId: messageId });
    }
  },
});
