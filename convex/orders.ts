import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthenticatedProfile } from "./helpers";

const orderValidator = v.object({
  _id: v.id("orders"),
  _creationTime: v.number(),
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
});

/**
 * List orders by date range with optional status filter.
 */
export const listByDate = query({
  args: {
    startDate: v.number(),
    endDate: v.number(),
    status: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("ready"),
        v.literal("delivered"),
        v.literal("cancelled"),
      ),
    ),
  },
  returns: v.array(orderValidator),
  handler: async (ctx, args) => {
    const profile = await getAuthenticatedProfile(ctx);
    if (!profile.shopId) {
      return [];
    }

    if (args.status) {
      // Filter by shopId + status, then filter by date in memory
      const orders = await ctx.db
        .query("orders")
        .withIndex("by_shopId_and_status", (q) =>
          q.eq("shopId", profile.shopId!).eq("status", args.status!),
        )
        .collect();

      return orders.filter(
        (o) => o.createdAt >= args.startDate && o.createdAt <= args.endDate,
      );
    }

    // Filter by shopId + createdAt range
    const orders = await ctx.db
      .query("orders")
      .withIndex("by_shopId_and_createdAt", (q) =>
        q
          .eq("shopId", profile.shopId!)
          .gte("createdAt", args.startDate)
          .lte("createdAt", args.endDate),
      )
      .collect();

    return orders;
  },
});

/**
 * List today's active orders (pending or ready).
 * Used for the realtime dashboard.
 */
export const listTodayActive = query({
  args: {},
  returns: v.array(orderValidator),
  handler: async (ctx) => {
    const profile = await getAuthenticatedProfile(ctx);
    if (!profile.shopId) {
      return [];
    }

    // Get start and end of today (UTC)
    const now = new Date();
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    ).getTime();
    const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1;

    // Get pending orders for today
    const pending = await ctx.db
      .query("orders")
      .withIndex("by_shopId_and_status", (q) =>
        q.eq("shopId", profile.shopId!).eq("status", "pending"),
      )
      .collect();

    // Get ready orders for today
    const ready = await ctx.db
      .query("orders")
      .withIndex("by_shopId_and_status", (q) =>
        q.eq("shopId", profile.shopId!).eq("status", "ready"),
      )
      .collect();

    // Filter to today and combine
    const todayOrders = [...pending, ...ready].filter(
      (o) => o.createdAt >= startOfDay && o.createdAt <= endOfDay,
    );

    // Sort by creation time (newest first)
    todayOrders.sort((a, b) => b.createdAt - a.createdAt);

    return todayOrders;
  },
});

/**
 * Create a new order. Both owner and staff.
 */
export const create = mutation({
  args: {
    customerId: v.id("customers"),
    totalAmount: v.number(),
    dueAt: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  returns: v.id("orders"),
  handler: async (ctx, args) => {
    const profile = await getAuthenticatedProfile(ctx);
    if (!profile.shopId) {
      throw new Error("No shop configured");
    }

    // Verify customer belongs to the same shop
    const customer = await ctx.db.get(args.customerId);
    if (!customer || customer.shopId !== profile.shopId) {
      throw new Error("Customer not found in your shop");
    }

    return await ctx.db.insert("orders", {
      shopId: profile.shopId,
      customerId: args.customerId,
      status: "pending",
      createdAt: Date.now(),
      dueAt: args.dueAt,
      totalAmount: args.totalAmount,
      notes: args.notes,
    });
  },
});

/**
 * Update order status. Both owner and staff.
 */
export const updateStatus = mutation({
  args: {
    orderId: v.id("orders"),
    status: v.union(
      v.literal("pending"),
      v.literal("ready"),
      v.literal("delivered"),
      v.literal("cancelled"),
    ),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const profile = await getAuthenticatedProfile(ctx);
    const order = await ctx.db.get(args.orderId);
    if (!order) {
      throw new Error("Order not found");
    }
    if (order.shopId !== profile.shopId) {
      throw new Error("You do not have access to this order");
    }

    await ctx.db.patch(args.orderId, { status: args.status });
    return null;
  },
});

/**
 * Update order details (amount, notes, dueAt). Both owner and staff.
 */
export const updateDetails = mutation({
  args: {
    orderId: v.id("orders"),
    totalAmount: v.optional(v.number()),
    notes: v.optional(v.string()),
    dueAt: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const profile = await getAuthenticatedProfile(ctx);
    const order = await ctx.db.get(args.orderId);
    if (!order) {
      throw new Error("Order not found");
    }
    if (order.shopId !== profile.shopId) {
      throw new Error("You do not have access to this order");
    }

    const updates: Record<string, number | string | undefined> = {};
    if (args.totalAmount !== undefined) updates.totalAmount = args.totalAmount;
    if (args.notes !== undefined) updates.notes = args.notes;
    if (args.dueAt !== undefined) updates.dueAt = args.dueAt;

    await ctx.db.patch(args.orderId, updates);
    return null;
  },
});
