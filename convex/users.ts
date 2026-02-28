import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

/** Mutation: ensure current user exists in Convex; call after Clerk sign-in. */
export const syncCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const clerkId = identity.subject;
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
      .unique();
    if (existing) return existing._id;
    const name = identity.name ?? identity.email ?? "Unknown";
    const imageUrl =
      typeof identity.picture === "string" ? identity.picture : undefined;
    const email =
      typeof identity.email === "string" ? identity.email : undefined;
    return await ctx.db.insert("users", { clerkId, name, imageUrl, email });
  },
});

/** List all users except the current one (for DM partner picker). */
export const listOthers = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const clerkId = identity.subject;
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
      .unique();
    if (!me) return [];
    const all = await ctx.db.query("users").collect();
    return all.filter((u) => u._id !== me._id);
  },
});

/** Search users by name (excluding current user). */
export const search = query({
  args: { searchTerm: v.string() },
  handler: async (ctx, { searchTerm }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const clerkId = identity.subject;
    const me = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
      .unique();
    if (!me) return [];
    const all = await ctx.db.query("users").collect();
    const term = searchTerm.trim().toLowerCase();
    if (!term) return all.filter((u) => u._id !== me._id);
    return all.filter(
      (u) => u._id !== me._id && u.name.toLowerCase().includes(term)
    );
  },
});

/** Get current user's Convex doc (for avatar/name in UI). */
export const getCurrent = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
  },
});
