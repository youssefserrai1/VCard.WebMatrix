import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const createQR = mutation({
  args: {
    type: v.union(
      v.literal("vcard"),
      v.literal("url"),
      v.literal("text"),
      v.literal("wifi"),
      v.literal("email"),
      v.literal("sms"),
      v.literal("phone")
    ),
    title: v.string(),
    description: v.optional(v.string()),
    destination: v.any(),
    design: v.object({
      foregroundColor: v.string(),
      backgroundColor: v.string(),
      logo: v.optional(v.string()),
      style: v.union(v.literal("square"), v.literal("rounded"), v.literal("dots")),
      size: v.number(),
      errorCorrection: v.union(v.literal("L"), v.literal("M"), v.literal("Q"), v.literal("H")),
    }),
    isDynamic: v.boolean(),
    folderId: v.optional(v.id("folders")),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Get user profile for plan limits
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .first();

    if (!profile) {
      throw new Error("User profile not found");
    }

    // Check QR limits based on plan
    const existingQRs = await ctx.db
      .query("qrs")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .collect();

    if (existingQRs.length >= profile.features.maxQRs) {
      throw new Error("QR code limit reached for your plan");
    }

    // Generate unique slug
    const baseSlug = args.title.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
    let slug = baseSlug;
    let counter = 1;

    while (true) {
      const existing = await ctx.db
        .query("qrs")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .first();
      
      if (!existing) break;
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const now = Date.now();
    
    return await ctx.db.insert("qrs", {
      ownerId: userId,
      type: args.type,
      slug,
      title: args.title,
      description: args.description,
      destination: args.destination,
      design: args.design,
      isDynamic: args.isDynamic,
      folderId: args.folderId,
      tags: args.tags || [],
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const updateQR = mutation({
  args: {
    id: v.id("qrs"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    destination: v.optional(v.any()),
    design: v.optional(v.object({
      foregroundColor: v.string(),
      backgroundColor: v.string(),
      logo: v.optional(v.string()),
      style: v.union(v.literal("square"), v.literal("rounded"), v.literal("dots")),
      size: v.number(),
      errorCorrection: v.union(v.literal("L"), v.literal("M"), v.literal("Q"), v.literal("H")),
    })),
    folderId: v.optional(v.id("folders")),
    tags: v.optional(v.array(v.string())),
    status: v.optional(v.union(v.literal("active"), v.literal("paused"), v.literal("archived"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const qr = await ctx.db.get(args.id);
    if (!qr) {
      throw new Error("QR code not found");
    }

    if (qr.ownerId !== userId) {
      throw new Error("Not authorized");
    }

    const updates: any = { updatedAt: Date.now() };
    
    if (args.title !== undefined) updates.title = args.title;
    if (args.description !== undefined) updates.description = args.description;
    if (args.destination !== undefined) updates.destination = args.destination;
    if (args.design !== undefined) updates.design = args.design;
    if (args.folderId !== undefined) updates.folderId = args.folderId;
    if (args.tags !== undefined) updates.tags = args.tags;
    if (args.status !== undefined) updates.status = args.status;

    await ctx.db.patch(args.id, updates);
  },
});

export const deleteQR = mutation({
  args: { id: v.id("qrs") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const qr = await ctx.db.get(args.id);
    if (!qr) {
      throw new Error("QR code not found");
    }

    if (qr.ownerId !== userId) {
      throw new Error("Not authorized");
    }

    await ctx.db.delete(args.id);
  },
});

export const listQRs = query({
  args: {
    folderId: v.optional(v.id("folders")),
    status: v.optional(v.union(v.literal("active"), v.literal("paused"), v.literal("archived"))),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    let qrs;

    if (args.search) {
      qrs = await ctx.db
        .query("qrs")
        .withSearchIndex("search_qrs", (q) => 
          q.search("title", args.search!).eq("ownerId", userId)
        )
        .collect();
    } else {
      qrs = await ctx.db
        .query("qrs")
        .withIndex("by_owner", (q) => q.eq("ownerId", userId))
        .collect();
    }

    // Apply filters
    if (args.folderId !== undefined) {
      qrs = qrs.filter(qr => qr.folderId === args.folderId);
    }

    if (args.status) {
      qrs = qrs.filter(qr => qr.status === args.status);
    }

    return qrs.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const getQR = query({
  args: { id: v.id("qrs") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const qr = await ctx.db.get(args.id);
    if (!qr) {
      throw new Error("QR code not found");
    }

    if (qr.ownerId !== userId) {
      throw new Error("Not authorized");
    }

    return qr;
  },
});

export const resolveSlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const qr = await ctx.db
      .query("qrs")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();

    if (!qr || qr.status !== "active") {
      return null;
    }

    // Check if QR has expired
    if (qr.expiresAt && qr.expiresAt < Date.now()) {
      return null;
    }

    return {
      id: qr._id,
      type: qr.type,
      destination: qr.destination,
      title: qr.title,
      password: qr.password,
    };
  },
});

export const bulkEdit = mutation({
  args: {
    ids: v.array(v.id("qrs")),
    updates: v.object({
      folderId: v.optional(v.id("folders")),
      status: v.optional(v.union(v.literal("active"), v.literal("paused"), v.literal("archived"))),
      tags: v.optional(v.array(v.string())),
    }),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const updates: any = { updatedAt: Date.now() };
    if (args.updates.folderId !== undefined) updates.folderId = args.updates.folderId;
    if (args.updates.status !== undefined) updates.status = args.updates.status;
    if (args.updates.tags !== undefined) updates.tags = args.updates.tags;

    for (const id of args.ids) {
      const qr = await ctx.db.get(id);
      if (qr && qr.ownerId === userId) {
        await ctx.db.patch(id, updates);
      }
    }
  },
});
