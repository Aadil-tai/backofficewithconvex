import { query, mutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { getAuthenticatedProfile, ensureOwnerRole } from "./helpers";

/**
 * Submit a contact message from the landing page.
 * No authentication required — this is a public form.
 */
export const submit = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    message: v.string(),
  },
  returns: v.id("contactMessages"),
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("contactMessages", {
      name: args.name,
      email: args.email,
      message: args.message,
      createdAt: Date.now(),
    });

    // Schedule emails to send in the background
    await ctx.scheduler.runAfter(0, internal.emails.sendContactEmails, {
      visitorName: args.name,
      visitorEmail: args.email,
      message: args.message,
    });

    return id;
  },
});

/**
 * List all contact messages (owner only).
 * Sorted newest first.
 */
export const list = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("contactMessages"),
      _creationTime: v.number(),
      name: v.string(),
      email: v.string(),
      message: v.string(),
      createdAt: v.number(),
    }),
  ),
  handler: async (ctx) => {
    const profile = await getAuthenticatedProfile(ctx);
    ensureOwnerRole(profile);

    const messages = await ctx.db.query("contactMessages").order("desc").collect();
    return messages;
  },
});
