import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const createFolder = mutation({
  args: {
    name: v.string(),
    parentId: v.optional(v.id("folders")),
    color: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    return await ctx.db.insert("folders", {
      name: args.name,
      ownerId: userId,
      parentId: args.parentId,
      color: args.color,
      createdAt: Date.now(),
    });
  },
});

export const listFolders = query({
  args: { parentId: v.optional(v.id("folders")) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    return await ctx.db
      .query("folders")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .filter((q) => q.eq(q.field("parentId"), args.parentId))
      .collect();
  },
});

export const deleteFolder = mutation({
  args: { id: v.id("folders") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const folder = await ctx.db.get(args.id);
    if (!folder || folder.ownerId !== userId) {
      throw new Error("Folder not found or not authorized");
    }

    // Move QRs in this folder to root
    const qrs = await ctx.db
      .query("qrs")
      .withIndex("by_folder", (q) => q.eq("folderId", args.id))
      .collect();

    for (const qr of qrs) {
      await ctx.db.patch(qr._id, { folderId: undefined });
    }

    await ctx.db.delete(args.id);
  },
});
