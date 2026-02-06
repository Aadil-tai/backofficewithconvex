import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { v } from "convex/values";

export default defineSchema({
  ...authTables,

  // Shop info — one record per shop
  shops: defineTable({
    name: v.string(),
    ownerUserId: v.id("users"),
  }),

  // App-level user profiles (linked to auth user via userId)
  profiles: defineTable({
    userId: v.id("users"), // links to authTables.users
    name: v.string(),
    email: v.string(),
    role: v.union(v.literal("owner"), v.literal("staff")),
    shopId: v.optional(v.id("shops")),
  })
    .index("by_userId", ["userId"])
    .index("by_shopId", ["shopId"])
    .index("by_email", ["email"]),

  // Customers of a shop
  customers: defineTable({
    shopId: v.id("shops"),
    name: v.string(),
    phone: v.string(),
    notes: v.optional(v.string()),
  })
    .index("by_shopId", ["shopId"])
    .searchIndex("search_name_phone", {
      searchField: "name",
      filterFields: ["shopId"],
    }),

  // Orders placed by customers
  orders: defineTable({
    shopId: v.id("shops"),
    customerId: v.id("customers"),
    status: v.union(
      v.literal("pending"),
      v.literal("ready"),
      v.literal("delivered"),
      v.literal("cancelled"),
    ),
    createdAt: v.number(),
    dueAt: v.optional(v.number()),
    totalAmount: v.number(),
    notes: v.optional(v.string()),
  })
    .index("by_shopId_and_status", ["shopId", "status"])
    .index("by_shopId_and_createdAt", ["shopId", "createdAt"])
    .index("by_customerId", ["customerId"]),

  // Payments attached to orders
  payments: defineTable({
    shopId: v.id("shops"),
    orderId: v.id("orders"),
    amount: v.number(),
    method: v.union(
      v.literal("cash"),
      v.literal("upi"),
      v.literal("card"),
      v.literal("other"),
    ),
    createdAt: v.number(),
  })
    .index("by_orderId", ["orderId"])
    .index("by_shopId", ["shopId"]),

  // Contact form submissions from the landing page
  contactMessages: defineTable({
    name: v.string(),
    email: v.string(),
    message: v.string(),
    createdAt: v.number(),
  }),
});
