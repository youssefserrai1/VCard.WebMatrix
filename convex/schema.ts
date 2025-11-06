import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  userProfiles: defineTable({
    userId: v.id("users"),
    role: v.union(v.literal("user"), v.literal("admin"), v.literal("reseller")),
    plan: v.string(), // "free", "pro", "business", "enterprise"
    stripeCustomerId: v.optional(v.string()),
    stripeSubscriptionId: v.optional(v.string()),
    connectAccountId: v.optional(v.string()),
    features: v.object({
      maxQRs: v.number(),
      customDomains: v.boolean(),
      analytics: v.boolean(),
      whiteLabel: v.boolean(),
      api: v.boolean(),
    }),
    trialEndsAt: v.optional(v.number()),
    subscriptionStatus: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user_id", ["userId"])
    .index("by_stripe_customer", ["stripeCustomerId"]),

  teams: defineTable({
    name: v.string(),
    ownerId: v.id("users"),
    members: v.array(v.object({
      userId: v.id("users"),
      role: v.union(v.literal("owner"), v.literal("admin"), v.literal("member")),
      joinedAt: v.number(),
    })),
    whiteLabel: v.object({
      enabled: v.boolean(),
      domain: v.optional(v.string()),
      logo: v.optional(v.string()),
      colors: v.optional(v.object({
        primary: v.string(),
        secondary: v.string(),
      })),
    }),
    seats: v.number(),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerId"]),

  qrs: defineTable({
    ownerId: v.id("users"),
    teamId: v.optional(v.id("teams")),
    type: v.union(
      v.literal("vcard"),
      v.literal("url"),
      v.literal("text"),
      v.literal("wifi"),
      v.literal("email"),
      v.literal("sms"),
      v.literal("phone")
    ),
    slug: v.string(),
    title: v.string(),
    description: v.optional(v.string()),
    destination: v.union(
      // VCard data
      v.object({
        type: v.literal("vcard"),
        firstName: v.string(),
        lastName: v.string(),
        company: v.optional(v.string()),
        title: v.optional(v.string()),
        phone: v.optional(v.string()),
        email: v.optional(v.string()),
        website: v.optional(v.string()),
        address: v.optional(v.object({
          street: v.string(),
          city: v.string(),
          state: v.string(),
          zip: v.string(),
          country: v.string(),
        })),
        social: v.optional(v.object({
          linkedin: v.optional(v.string()),
          twitter: v.optional(v.string()),
          facebook: v.optional(v.string()),
          instagram: v.optional(v.string()),
        })),
        avatar: v.optional(v.string()),
      }),
      // URL redirect
      v.object({
        type: v.literal("url"),
        url: v.string(),
      }),
      // Plain text
      v.object({
        type: v.literal("text"),
        text: v.string(),
      }),
      // WiFi credentials
      v.object({
        type: v.literal("wifi"),
        ssid: v.string(),
        password: v.string(),
        security: v.union(v.literal("WPA"), v.literal("WEP"), v.literal("nopass")),
        hidden: v.boolean(),
      }),
    ),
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
    tags: v.array(v.string()),
    status: v.union(v.literal("active"), v.literal("paused"), v.literal("archived")),
    customDomain: v.optional(v.string()),
    password: v.optional(v.string()),
    expiresAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_team", ["teamId"])
    .index("by_slug", ["slug"])
    .index("by_folder", ["folderId"])
    .index("by_status", ["status"])
    .searchIndex("search_qrs", {
      searchField: "title",
      filterFields: ["ownerId", "teamId", "type", "status"],
    }),

  scans: defineTable({
    qrId: v.id("qrs"),
    timestamp: v.number(),
    ipHash: v.string(),
    userAgent: v.optional(v.string()),
    device: v.optional(v.object({
      type: v.string(), // mobile, desktop, tablet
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
  })
    .index("by_qr", ["qrId"])
    .index("by_timestamp", ["timestamp"])
    .index("by_qr_and_timestamp", ["qrId", "timestamp"]),

  folders: defineTable({
    name: v.string(),
    ownerId: v.id("users"),
    teamId: v.optional(v.id("teams")),
    parentId: v.optional(v.id("folders")),
    color: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_team", ["teamId"])
    .index("by_parent", ["parentId"]),

  uploads: defineTable({
    ownerId: v.id("users"),
    kind: v.union(v.literal("avatar"), v.literal("logo"), v.literal("asset")),
    key: v.string(),
    url: v.string(),
    filename: v.string(),
    size: v.number(),
    mimeType: v.string(),
    metadata: v.optional(v.object({
      width: v.optional(v.number()),
      height: v.optional(v.number()),
      alt: v.optional(v.string()),
    })),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_kind", ["kind"]),

  plans: defineTable({
    code: v.string(),
    name: v.string(),
    description: v.string(),
    stripePriceId: v.string(),
    interval: v.union(v.literal("month"), v.literal("year")),
    price: v.number(),
    currency: v.string(),
    limits: v.object({
      qrs: v.number(),
      scans: v.number(),
      storage: v.number(), // in MB
      customDomains: v.number(),
      teamMembers: v.number(),
    }),
    features: v.array(v.string()),
    isActive: v.boolean(),
    sortOrder: v.number(),
  })
    .index("by_code", ["code"])
    .index("by_active", ["isActive"]),

  forms: defineTable({
    qrId: v.id("qrs"),
    title: v.string(),
    description: v.optional(v.string()),
    schema: v.array(v.object({
      id: v.string(),
      type: v.union(
        v.literal("text"),
        v.literal("email"),
        v.literal("phone"),
        v.literal("textarea"),
        v.literal("select"),
        v.literal("checkbox"),
        v.literal("radio")
      ),
      label: v.string(),
      placeholder: v.optional(v.string()),
      required: v.boolean(),
      options: v.optional(v.array(v.string())),
    })),
    settings: v.object({
      submitText: v.string(),
      successMessage: v.string(),
      redirectUrl: v.optional(v.string()),
      emailNotifications: v.boolean(),
      notificationEmail: v.optional(v.string()),
    }),
    createdAt: v.number(),
  })
    .index("by_qr", ["qrId"]),

  formResponses: defineTable({
    formId: v.id("forms"),
    qrId: v.id("qrs"),
    response: v.record(v.string(), v.any()),
    submittedAt: v.number(),
    ipHash: v.string(),
    userAgent: v.optional(v.string()),
  })
    .index("by_form", ["formId"])
    .index("by_qr", ["qrId"])
    .index("by_submitted_at", ["submittedAt"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
