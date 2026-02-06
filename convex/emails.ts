import { components } from "./_generated/api";
import { Resend } from "@convex-dev/resend";
import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

const resend = new Resend(components.resend, {
  testMode: false,
});

/**
 * Send thank-you email to visitor + notification email to admin.
 * Called internally after a contact form submission.
 */
export const sendContactEmails = internalMutation({
  args: {
    visitorName: v.string(),
    visitorEmail: v.string(),
    message: v.string(),
  },
  handler: async (ctx, { visitorName, visitorEmail, message }) => {
    const senderEmail =
      process.env.SENDER_EMAIL ?? "Micro-Backoffice <onboarding@resend.dev>";
    const adminEmail =
      process.env.ADMIN_EMAIL ?? "delivered@resend.dev";

    console.log("Sending emails with:", { senderEmail, adminEmail, visitorEmail });

    // 1. Thank-you email to the visitor
    await resend.sendEmail(ctx, {
      from: senderEmail,
      to: visitorEmail,
      subject: "Thanks for contacting Micro-Backoffice!",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #18181b;">Thank you, ${visitorName}!</h2>
          <p style="color: #52525b; line-height: 1.6;">
            We received your message and appreciate you reaching out.
            Our team will get back to you as soon as possible.
          </p>
          <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;" />
          <p style="color: #a1a1aa; font-size: 12px;">
            Micro-Backoffice — Management tool for local shops
          </p>
        </div>
      `,
    });

    // 2. Notification email to admin
    await resend.sendEmail(ctx, {
      from: senderEmail,
      to: adminEmail,
      subject: `New enquiry from ${visitorName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #18181b;">New Contact Form Submission</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #71717a; width: 100px;">Name:</td>
              <td style="padding: 8px 0; color: #18181b; font-weight: 600;">${visitorName}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #71717a;">Email:</td>
              <td style="padding: 8px 0; color: #18181b;">
                <a href="mailto:${visitorEmail}" style="color: #2563eb;">${visitorEmail}</a>
              </td>
            </tr>
          </table>
          <div style="margin-top: 16px; padding: 16px; background: #f4f4f5; border-radius: 8px;">
            <p style="color: #71717a; margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase;">Message</p>
            <p style="color: #18181b; margin: 0; line-height: 1.6;">${message}</p>
          </div>
          <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;" />
          <p style="color: #a1a1aa; font-size: 12px;">
            Sent from Micro-Backoffice contact form
          </p>
        </div>
      `,
    });
  },
});
