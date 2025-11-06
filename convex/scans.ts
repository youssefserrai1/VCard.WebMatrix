import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const trackScan = mutation({
  args: {
    qrId: v.id("qrs"),
    ipHash: v.string(),
    userAgent: v.optional(v.string()),
    device: v.optional(v.object({
      type: v.string(),
      brand: v.optional(v.string()),
      model: v.optional(v.string()),
    })),
    os: v.optional(v.object({
      name: v.string(),
      version: v.optional(v.string()),
    })),
    browser: v.optional(v.object({
      name: v.string(),
      version: v.optional(v.string()),
    })),
    geo: v.optional(v.object({
      country: v.string(),
      region: v.optional(v.string()),
      city: v.optional(v.string()),
      timezone: v.optional(v.string()),
    })),
    referrer: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const qr = await ctx.db.get(args.qrId);
    if (!qr) {
      throw new Error("QR code not found");
    }

    await ctx.db.insert("scans", {
      qrId: args.qrId,
      timestamp: Date.now(),
      ipHash: args.ipHash,
      userAgent: args.userAgent,
      device: args.device,
      os: args.os,
      browser: args.browser,
      geo: args.geo,
      referrer: args.referrer,
    });
  },
});

export const getStats = query({
  args: {
    qrId: v.id("qrs"),
    range: v.optional(v.union(
      v.literal("24h"),
      v.literal("7d"),
      v.literal("30d"),
      v.literal("90d"),
      v.literal("1y")
    )),
    groupBy: v.optional(v.union(
      v.literal("hour"),
      v.literal("day"),
      v.literal("week"),
      v.literal("month")
    )),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const qr = await ctx.db.get(args.qrId);
    if (!qr || qr.ownerId !== userId) {
      throw new Error("QR code not found or not authorized");
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Get user profile for analytics access
    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .first();

    if (!profile?.features.analytics) {
      throw new Error("Analytics not available in your plan");
    }

    // Calculate time range
    const now = Date.now();
    let startTime = now;
    
    switch (args.range) {
      case "24h":
        startTime = now - 24 * 60 * 60 * 1000;
        break;
      case "7d":
        startTime = now - 7 * 24 * 60 * 60 * 1000;
        break;
      case "30d":
        startTime = now - 30 * 24 * 60 * 60 * 1000;
        break;
      case "90d":
        startTime = now - 90 * 24 * 60 * 60 * 1000;
        break;
      case "1y":
        startTime = now - 365 * 24 * 60 * 60 * 1000;
        break;
      default:
        startTime = now - 30 * 24 * 60 * 60 * 1000; // Default to 30 days
    }

    const scans = await ctx.db
      .query("scans")
      .withIndex("by_qr_and_timestamp", (q) => 
        q.eq("qrId", args.qrId).gte("timestamp", startTime)
      )
      .collect();

    // Group scans by time period
    const groupedScans = new Map<string, number>();
    const deviceStats = new Map<string, number>();
    const osStats = new Map<string, number>();
    const browserStats = new Map<string, number>();
    const countryStats = new Map<string, number>();

    scans.forEach(scan => {
      // Time grouping
      let timeKey: string;
      const date = new Date(scan.timestamp);
      
      switch (args.groupBy) {
        case "hour":
          timeKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${date.getHours()}`;
          break;
        case "day":
          timeKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
          break;
        case "week":
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          timeKey = `${weekStart.getFullYear()}-${weekStart.getMonth()}-${weekStart.getDate()}`;
          break;
        case "month":
          timeKey = `${date.getFullYear()}-${date.getMonth()}`;
          break;
        default:
          timeKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      }

      groupedScans.set(timeKey, (groupedScans.get(timeKey) || 0) + 1);

      // Device stats
      if (scan.device?.type) {
        deviceStats.set(scan.device.type, (deviceStats.get(scan.device.type) || 0) + 1);
      }

      // OS stats
      if (scan.os?.name) {
        osStats.set(scan.os.name, (osStats.get(scan.os.name) || 0) + 1);
      }

      // Browser stats
      if (scan.browser?.name) {
        browserStats.set(scan.browser.name, (browserStats.get(scan.browser.name) || 0) + 1);
      }

      // Country stats
      if (scan.geo?.country) {
        countryStats.set(scan.geo.country, (countryStats.get(scan.geo.country) || 0) + 1);
      }
    });

    return {
      totalScans: scans.length,
      uniqueScans: new Set(scans.map(s => s.ipHash)).size,
      timeSeriesData: Array.from(groupedScans.entries()).map(([time, count]) => ({
        time,
        count,
      })),
      deviceBreakdown: Array.from(deviceStats.entries()).map(([device, count]) => ({
        device,
        count,
        percentage: Math.round((count / scans.length) * 100),
      })),
      osBreakdown: Array.from(osStats.entries()).map(([os, count]) => ({
        os,
        count,
        percentage: Math.round((count / scans.length) * 100),
      })),
      browserBreakdown: Array.from(browserStats.entries()).map(([browser, count]) => ({
        browser,
        count,
        percentage: Math.round((count / scans.length) * 100),
      })),
      countryBreakdown: Array.from(countryStats.entries()).map(([country, count]) => ({
        country,
        count,
        percentage: Math.round((count / scans.length) * 100),
      })),
    };
  },
});

export const getDashboardStats = query({
  args: {},
  handler: async (ctx) => {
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

    // Get user's QR codes
    const qrs = await ctx.db
      .query("qrs")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .collect();

    const qrIds = qrs.map(qr => qr._id);

    // Get scans for the last 30 days
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recentScans = await ctx.db
      .query("scans")
      .withIndex("by_timestamp", (q) => q.gte("timestamp", thirtyDaysAgo))
      .collect();

    const userScans = recentScans.filter(scan => qrIds.includes(scan.qrId));

    // Calculate daily scans for the last 7 days
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const weeklyScans = userScans.filter(scan => scan.timestamp >= sevenDaysAgo);

    const dailyScans = new Map<string, number>();
    weeklyScans.forEach(scan => {
      const date = new Date(scan.timestamp);
      const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      dailyScans.set(dateKey, (dailyScans.get(dateKey) || 0) + 1);
    });

    return {
      totalQRs: qrs.length,
      activeQRs: qrs.filter(qr => qr.status === "active").length,
      totalScans: userScans.length,
      uniqueScans: new Set(userScans.map(s => s.ipHash)).size,
      planLimits: profile?.features || {
        maxQRs: 10,
        customDomains: false,
        analytics: true,
        whiteLabel: false,
        api: false,
      },
      dailyScansChart: Array.from(dailyScans.entries()).map(([date, count]) => ({
        date,
        scans: count,
      })),
      topQRs: qrs
        .map(qr => ({
          id: qr._id,
          title: qr.title,
          scans: userScans.filter(scan => scan.qrId === qr._id).length,
        }))
        .sort((a, b) => b.scans - a.scans)
        .slice(0, 5),
    };
  },
});
