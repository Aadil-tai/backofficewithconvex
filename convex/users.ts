import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { getAuthenticatedProfile, ensureOwnerRole } from "./helpers";

/**
 * Get the current authenticated user's profile and role.
 * Returns null if not authenticated or no profile exists.
 */
export const getCurrentUser = query({
  args: {},
  returns: v.union(
    v.object({
      _id: v.id("profiles"),
      _creationTime: v.number(),
      userId: v.id("users"),
      name: v.string(),
      email: v.string(),
      role: v.union(v.literal("owner"), v.literal("staff")),
      shopId: v.optional(v.id("shops")),
    }),
    v.null(),
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();

    return profile;
  },
});

/**
 * First-time setup: create a shop and mark the current user as owner.
 * Called once after the first user signs up.
 */
export const ensureOwner = mutation({
  args: {
    shopName: v.string(),
    userName: v.string(),
  },
  returns: v.object({
    profileId: v.id("profiles"),
    shopId: v.id("shops"),
  }),
  handler: async (ctx, args) => {
    let userId = await getAuthUserId(ctx);
    console.log("ensureOwner called. userId:", userId);

    // DEV BYPASS: If not authenticated, fallback to a dev user
    if (!userId) {
      console.log("No auth detected. Entering dev bypass mode.");
      const devEmail = "admin@example.com";

      // Check if dev user already exists
      const existingDevUser = await ctx.db
        .query("users")
        .filter((q) => q.eq(q.field("email"), devEmail))
        .first();

      if (existingDevUser) {
        userId = existingDevUser._id;
        console.log("Using existing dev user:", userId);
      } else {
        userId = await ctx.db.insert("users", { email: devEmail });
        console.log("Created new dev user:", userId);
      }
    }

    // Get the auth user to grab email
    const authUser = await ctx.db.get(userId);
    const email = authUser?.email ?? "";

    // Check if profile already exists
    const existing = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();

    let profileId;
    if (existing) {
      console.log("Profile already exists, using it:", existing._id);
      profileId = existing._id;
      // Optionally update name if needed
    } else {
      // Create the profile first (without shopId)
      profileId = await ctx.db.insert("profiles", {
        userId,
        name: args.userName,
        email,
        role: "owner",
      });
    }

    // Create the shop with owner reference
    const shopId = await ctx.db.insert("shops", {
      name: args.shopName,
      ownerUserId: userId,
    });

    // Update profile with shopId
    await ctx.db.patch(profileId, { shopId });

    return { profileId, shopId };
  },
});

/**
 * Owner invites a new staff member.
 */
export const inviteStaff = mutation({
  args: {
    email: v.string(),
    name: v.string(),
  },
  returns: v.id("profiles"),
  handler: async (ctx, args) => {
    const owner = await getAuthenticatedProfile(ctx);
    ensureOwnerRole(owner);

    if (!owner.shopId) {
      throw new Error("Owner has no shop configured");
    }

    const existingProfile = await ctx.db
      .query("profiles")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .unique();

    if (existingProfile) {
      throw new Error("A user with this email already exists");
    }

    const profileId = await ctx.db.insert("profiles", {
      userId: "" as any,
      name: args.name,
      email: args.email,
      role: "staff",
      shopId: owner.shopId,
    });

    return profileId;
  },
});

/**
 * Called after a staff member signs up to link their auth user to the profile.
 */
export const linkStaffProfile = mutation({
  args: {},
  returns: v.union(
    v.object({
      _id: v.id("profiles"),
      _creationTime: v.number(),
      userId: v.id("users"),
      name: v.string(),
      email: v.string(),
      role: v.union(v.literal("owner"), v.literal("staff")),
      shopId: v.optional(v.id("shops")),
    }),
    v.null(),
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    // Check if already linked
    const existingProfile = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();

    if (existingProfile) {
      return existingProfile;
    }

    // Find unlinked profile by email
    const authUser = await ctx.db.get(userId);
    if (authUser?.email) {
      const pendingProfile = await ctx.db
        .query("profiles")
        .withIndex("by_email", (q) => q.eq("email", authUser.email!))
        .unique();

      if (pendingProfile && !pendingProfile.userId) {
        await ctx.db.patch(pendingProfile._id, { userId });
        return await ctx.db.get(pendingProfile._id);
      }
    }

    return null;
  },
});

/**
 * List all staff members for the current shop (owner only).
 */
export const listStaff = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("profiles"),
      _creationTime: v.number(),
      userId: v.id("users"),
      name: v.string(),
      email: v.string(),
      role: v.union(v.literal("owner"), v.literal("staff")),
      shopId: v.optional(v.id("shops")),
    }),
  ),
  handler: async (ctx) => {
    const profile = await getAuthenticatedProfile(ctx);
    ensureOwnerRole(profile);

    if (!profile.shopId) {
      return [];
    }

    const staff = await ctx.db
      .query("profiles")
      .withIndex("by_shopId", (q) => q.eq("shopId", profile.shopId))
      .collect();

    return staff;
  },
});
