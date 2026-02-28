import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

/**
 * Chat app schema: users (Clerk-synced), conversations (1:1 and groups),
 * messages, presence/typing/unread, reactions, and per-user conversation prefs (e.g. pinned).
 * Indexes support lookups by participant key, conversation+time, user, and composite keys.
 */
export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    imageUrl: v.optional(v.string()),
    email: v.optional(v.string()),
  }).index("by_clerk_id", ["clerkId"]),

  conversations: defineTable({
    participantIds: v.array(v.id("users")),
    participantKey: v.string(), // sorted ids joined for unique lookup
    name: v.optional(v.string()),
    createdAt: v.number(),
    pinnedMessageId: v.optional(v.id("messages")),
  }).index("by_participant_key", ["participantKey"]),

  messages: defineTable({
    conversationId: v.id("conversations"),
    senderId: v.id("users"),
    content: v.string(),
    deleted: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_conversation", ["conversationId"])
    .index("by_conversation_created", ["conversationId", "createdAt"]),

  presence: defineTable({
    userId: v.id("users"),
    lastSeenAt: v.number(),
  }).index("by_user", ["userId"]),

  typing: defineTable({
    conversationId: v.id("conversations"),
    userId: v.id("users"),
    updatedAt: v.number(),
  }).index("by_conversation", ["conversationId"]),

  unread: defineTable({
    conversationId: v.id("conversations"),
    userId: v.id("users"),
    count: v.number(),
    lastReadAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_conversation_user", ["conversationId", "userId"]),

  reactions: defineTable({
    messageId: v.id("messages"),
    userId: v.id("users"),
    emoji: v.string(),
  })
    .index("by_message", ["messageId"])
    .index("by_message_user_emoji", ["messageId", "userId", "emoji"]),

  // Per-user conversation prefs (e.g. pinned chats)
  userConversationPrefs: defineTable({
    userId: v.id("users"),
    conversationId: v.id("conversations"),
    pinnedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_conversation", ["userId", "conversationId"]),
});
