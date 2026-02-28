import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

function getParticipantKey(ids: import("./_generated/dataModel").Id<"users">[]) {
  return [...ids].sort((a, b) => (a < b ? -1 : 1)).join("|");
}

/** Get or create a 1:1 conversation between current user and another user. */
export const getOrCreate = mutation({
  args: { otherUserId: v.id("users") },
  handler: async (ctx, { otherUserId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) throw new Error("Current user not synced to Convex");
    const other = await ctx.db.get(otherUserId);
    if (!other) throw new Error("Other user not found");
    const participantIds = [me._id, other._id];
    const participantKey = getParticipantKey(participantIds);
    const existing = await ctx.db
      .query("conversations")
      .withIndex("by_participant_key", (q) => q.eq("participantKey", participantKey))
      .unique();
    if (existing) return existing._id;
    return await ctx.db.insert("conversations", {
      participantIds,
      participantKey,
      createdAt: Date.now(),
    });
  },
});

/** Create a group conversation with multiple members and a name. */
export const createGroup = mutation({
  args: {
    name: v.string(),
    memberIds: v.array(v.id("users")),
  },
  handler: async (ctx, { name, memberIds }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) throw new Error("Current user not synced to Convex");
    const participantIds = [me._id, ...memberIds.filter((id) => id !== me._id)];
    if (participantIds.length < 2) throw new Error("Group must have at least 2 members");
    const participantKey = "group:" + getParticipantKey(participantIds);
    return await ctx.db.insert("conversations", {
      participantIds,
      participantKey,
      name: name.trim() || undefined,
      createdAt: Date.now(),
    });
  },
});

/** List conversations with preview: 1:1 has otherParticipant, groups have name + memberCount. Pinned first. */
export const listWithPreviews = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) return [];
    const pinnedRows = await ctx.db
      .query("userConversationPrefs")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();
    const pinnedSet = new Set(pinnedRows.map((r) => r.conversationId));
    const conversations = await ctx.db.query("conversations").collect();
    const mine = conversations.filter((c) => c.participantIds.includes(me._id));
    const unreadRows = await ctx.db
      .query("unread")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();
    const unreadMap = new Map(
      unreadRows.map((r) => [r.conversationId, r.count])
    );
    const result = [];
    for (const conv of mine) {
      const isGroup = conv.participantIds.length > 2 || (conv.participantKey && conv.participantKey.startsWith("group:"));
      const otherId = conv.participantIds.find((id) => id !== me._id);
      const other = otherId ? await ctx.db.get(otherId) : null;
      const messages = await ctx.db
        .query("messages")
        .withIndex("by_conversation_created", (q) =>
          q.eq("conversationId", conv._id)
        )
        .order("desc")
        .take(1);
      const lastMessage = messages[0] ?? null;
      result.push({
        conversationId: conv._id,
        isGroup: !!isGroup,
        name: conv.name ?? null,
        memberCount: conv.participantIds.length,
        otherParticipant: !isGroup && other
          ? { _id: other._id, name: other.name, imageUrl: other.imageUrl }
          : null,
        lastMessage: lastMessage
          ? {
              content: lastMessage.deleted
                ? "This message was deleted"
                : lastMessage.content,
              createdAt: lastMessage.createdAt,
            }
          : null,
        unreadCount: unreadMap.get(conv._id) ?? 0,
        isPinned: pinnedSet.has(conv._id),
      });
    }
    result.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      const aTime = a.lastMessage?.createdAt ?? 0;
      const bTime = b.lastMessage?.createdAt ?? 0;
      return bTime - aTime;
    });
    return result;
  },
});

/** Get a single conversation by id. */
export const get = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    return await ctx.db.get(conversationId);
  },
});

/** Get participant details for a conversation (for group member list). */
export const getParticipants = query({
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
    const result = [];
    for (const id of conv.participantIds) {
      const user = await ctx.db.get(id);
      if (user) result.push({ _id: user._id, name: user.name, imageUrl: user.imageUrl });
    }
    return result;
  },
});

/** Add members to a group conversation. Only groups; caller must be a participant. */
export const addMembers = mutation({
  args: {
    conversationId: v.id("conversations"),
    userIds: v.array(v.id("users")),
  },
  handler: async (ctx, { conversationId, userIds }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) throw new Error("Current user not synced to Convex");
    const conv = await ctx.db.get(conversationId);
    if (!conv) throw new Error("Conversation not found");
    if (!conv.participantIds.includes(me._id)) throw new Error("Not a member");
    const isGroup = conv.participantIds.length > 2 || (conv.participantKey && conv.participantKey.startsWith("group:"));
    if (!isGroup) throw new Error("Can only add members to a group");
    const existingSet = new Set(conv.participantIds);
    const toAdd = userIds.filter((id) => !existingSet.has(id));
    for (const id of toAdd) {
      const u = await ctx.db.get(id);
      if (u) existingSet.add(id);
    }
    const participantIds = Array.from(existingSet);
    const participantKey = "group:" + getParticipantKey(participantIds);
    await ctx.db.patch(conversationId, { participantIds, participantKey });
  },
});

/** Leave a group conversation. Removes current user from participants. */
export const leaveGroup = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) throw new Error("Current user not synced to Convex");
    const conv = await ctx.db.get(conversationId);
    if (!conv) throw new Error("Conversation not found");
    if (!conv.participantIds.includes(me._id)) throw new Error("Not a member");
    const isGroup = conv.participantIds.length > 2 || (conv.participantKey && conv.participantKey.startsWith("group:"));
    if (!isGroup) throw new Error("Can only leave a group chat");
    const participantIds = conv.participantIds.filter((id) => id !== me._id);
    if (participantIds.length < 2) {
      const messages = await ctx.db
        .query("messages")
        .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
        .collect();
      for (const msg of messages) {
        const reactions = await ctx.db
          .query("reactions")
          .withIndex("by_message", (q) => q.eq("messageId", msg._id))
          .collect();
        for (const r of reactions) await ctx.db.delete(r._id);
        await ctx.db.delete(msg._id);
      }
      const unreadRows = await ctx.db
        .query("unread")
        .withIndex("by_conversation_user", (q) => q.eq("conversationId", conversationId))
        .collect();
      for (const r of unreadRows) await ctx.db.delete(r._id);
      const typingRows = await ctx.db
        .query("typing")
        .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
        .collect();
      for (const t of typingRows) await ctx.db.delete(t._id);
      await ctx.db.delete(conversationId);
    } else {
      const participantKey = "group:" + getParticipantKey(participantIds);
      await ctx.db.patch(conversationId, { participantIds, participantKey });
    }
    const unreadRow = await ctx.db
      .query("unread")
      .withIndex("by_conversation_user", (q) =>
        q.eq("conversationId", conversationId).eq("userId", me._id)
      )
      .unique();
    if (unreadRow) await ctx.db.delete(unreadRow._id);
  },
});

/** Delete a conversation and all its data (for 1:1 "Delete chat"). */
export const deleteConversation = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, { conversationId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!me) throw new Error("Current user not synced to Convex");
    const conv = await ctx.db.get(conversationId);
    if (!conv) throw new Error("Conversation not found");
    if (!conv.participantIds.includes(me._id)) throw new Error("Not a member");
    const isGroup = conv.participantIds.length > 2 || (conv.participantKey && conv.participantKey.startsWith("group:"));
    if (isGroup) throw new Error("Use Leave group for groups");
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
      .collect();
    for (const msg of messages) {
      const reactions = await ctx.db
        .query("reactions")
        .withIndex("by_message", (q) => q.eq("messageId", msg._id))
        .collect();
      for (const r of reactions) await ctx.db.delete(r._id);
      await ctx.db.delete(msg._id);
    }
    const unreadRows = await ctx.db
      .query("unread")
      .withIndex("by_conversation_user", (q) => q.eq("conversationId", conversationId))
      .collect();
    for (const r of unreadRows) await ctx.db.delete(r._id);
    const typingRows = await ctx.db
      .query("typing")
      .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
      .collect();
    for (const t of typingRows) await ctx.db.delete(t._id);
    await ctx.db.delete(conversationId);
  },
});
