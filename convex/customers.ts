import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthenticatedProfile, ensureOwnerRole } from "./helpers";

/**
 * List all customers for the current shop.
 * Optional search by name (uses full-text search).
 */
export const list = query({
  args: {
    search: v.optional(v.string()),
  },
  returns: v.array(
    v.object({
      _id: v.id("customers"),
      _creationTime: v.number(),
      shopId: v.id("shops"),
      name: v.string(),
      phone: v.string(),
      notes: v.optional(v.string()),
    }),
  ),
  handler: async (ctx, args) => {
    const profile = await getAuthenticatedProfile(ctx);
    if (!profile.shopId) {
      return [];
    }

    if (args.search && args.search.trim() !== "") {
      return await ctx.db
        .query("customers")
        .withSearchIndex("search_name_phone", (q) =>
          q.search("name", args.search!).eq("shopId", profile.shopId!),
        )
        .take(50);
    }

    return await ctx.db
      .query("customers")
      .withIndex("by_shopId", (q) => q.eq("shopId", profile.shopId!))
      .collect();
  },
});

/**
 * Create a new customer. Both owner and staff can do this.
 */
export const create = mutation({
  args: {
    name: v.string(),
    phone: v.string(),
    notes: v.optional(v.string()),
  },
  returns: v.id("customers"),
  handler: async (ctx, args) => {
    const profile = await getAuthenticatedProfile(ctx);
    if (!profile.shopId) {
      throw new Error("No shop configured");
    }

    return await ctx.db.insert("customers", {
      shopId: profile.shopId,
      name: args.name,
      phone: args.phone,
      notes: args.notes,
    });
  },
});

/**
 * Update a customer. Both owner and staff can do this.
 */
export const update = mutation({
  args: {
    customerId: v.id("customers"),
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const profile = await getAuthenticatedProfile(ctx);
    const customer = await ctx.db.get(args.customerId);
    if (!customer) {
      throw new Error("Customer not found");
    }
    if (customer.shopId !== profile.shopId) {
      throw new Error("You do not have access to this customer");
    }

    const updates: Record<string, string | undefined> = {};
    if (args.name !== undefined) updates.name = args.name;
    if (args.phone !== undefined) updates.phone = args.phone;
    if (args.notes !== undefined) updates.notes = args.notes;

    await ctx.db.patch(args.customerId, updates);
    return null;
  },
});

/**
 * Delete a customer. Owner only.
 */
export const remove = mutation({
  args: {
    customerId: v.id("customers"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const profile = await getAuthenticatedProfile(ctx);
    ensureOwnerRole(profile);

    const customer = await ctx.db.get(args.customerId);
    if (!customer) {
      throw new Error("Customer not found");
    }
    if (customer.shopId !== profile.shopId) {
      throw new Error("You do not have access to this customer");
    }

    await ctx.db.delete(args.customerId);
    return null;
  },
});
