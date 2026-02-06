import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthenticatedProfile } from "./helpers";

/**
 * List all payments for a specific order.
 */
export const listByOrder = query({
  args: {
    orderId: v.id("orders"),
  },
  returns: v.array(
    v.object({
      _id: v.id("payments"),
      _creationTime: v.number(),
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
    }),
  ),
  handler: async (ctx, args) => {
    const profile = await getAuthenticatedProfile(ctx);

    // Verify the order belongs to the user's shop
    const order = await ctx.db.get(args.orderId);
    if (!order || order.shopId !== profile.shopId) {
      throw new Error("Order not found in your shop");
    }

    return await ctx.db
      .query("payments")
      .withIndex("by_orderId", (q) => q.eq("orderId", args.orderId))
      .collect();
  },
});

/**
 * Add a payment to an order. Returns the remaining balance.
 */
export const addPayment = mutation({
  args: {
    orderId: v.id("orders"),
    amount: v.number(),
    method: v.union(
      v.literal("cash"),
      v.literal("upi"),
      v.literal("card"),
      v.literal("other"),
    ),
  },
  returns: v.object({
    paymentId: v.id("payments"),
    remainingBalance: v.number(),
  }),
  handler: async (ctx, args) => {
    const profile = await getAuthenticatedProfile(ctx);
    if (!profile.shopId) {
      throw new Error("No shop configured");
    }

    const order = await ctx.db.get(args.orderId);
    if (!order) {
      throw new Error("Order not found");
    }
    if (order.shopId !== profile.shopId) {
      throw new Error("You do not have access to this order");
    }

    if (args.amount <= 0) {
      throw new Error("Payment amount must be positive");
    }

    // Calculate existing payments
    const existingPayments = await ctx.db
      .query("payments")
      .withIndex("by_orderId", (q) => q.eq("orderId", args.orderId))
      .collect();

    const totalPaid = existingPayments.reduce((sum, p) => sum + p.amount, 0);
    const remainingAfter = order.totalAmount - totalPaid - args.amount;

    if (remainingAfter < 0) {
      throw new Error(
        `Payment of ${args.amount} exceeds remaining balance of ${order.totalAmount - totalPaid}`,
      );
    }

    const paymentId = await ctx.db.insert("payments", {
      shopId: profile.shopId,
      orderId: args.orderId,
      amount: args.amount,
      method: args.method,
      createdAt: Date.now(),
    });

    return { paymentId, remainingBalance: remainingAfter };
  },
});

/**
 * Get payment summary for an order: total paid vs total amount.
 */
export const summaryForOrder = query({
  args: {
    orderId: v.id("orders"),
  },
  returns: v.object({
    totalAmount: v.number(),
    totalPaid: v.number(),
    remainingBalance: v.number(),
    isFullyPaid: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const profile = await getAuthenticatedProfile(ctx);

    const order = await ctx.db.get(args.orderId);
    if (!order || order.shopId !== profile.shopId) {
      throw new Error("Order not found in your shop");
    }

    const payments = await ctx.db
      .query("payments")
      .withIndex("by_orderId", (q) => q.eq("orderId", args.orderId))
      .collect();

    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    const remainingBalance = order.totalAmount - totalPaid;

    return {
      totalAmount: order.totalAmount,
      totalPaid,
      remainingBalance,
      isFullyPaid: remainingBalance <= 0,
    };
  },
});
