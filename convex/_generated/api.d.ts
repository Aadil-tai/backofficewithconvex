/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type { FunctionReference } from "convex/server";
import type { GenericId as Id } from "convex/values";

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: {
  auth: {
    isAuthenticated: FunctionReference<"query", "public", {}, any>;
    signIn: FunctionReference<
      "action",
      "public",
      {
        calledBy?: string;
        params?: any;
        provider?: string;
        refreshToken?: string;
        verifier?: string;
      },
      any
    >;
    signOut: FunctionReference<"action", "public", {}, any>;
  };
  contact: {
    list: FunctionReference<
      "query",
      "public",
      {},
      Array<{
        _creationTime: number;
        _id: Id<"contactMessages">;
        createdAt: number;
        email: string;
        message: string;
        name: string;
      }>
    >;
    submit: FunctionReference<
      "mutation",
      "public",
      { email: string; message: string; name: string },
      Id<"contactMessages">
    >;
  };
  customers: {
    create: FunctionReference<
      "mutation",
      "public",
      { name: string; notes?: string; phone: string },
      Id<"customers">
    >;
    list: FunctionReference<
      "query",
      "public",
      { search?: string },
      Array<{
        _creationTime: number;
        _id: Id<"customers">;
        name: string;
        notes?: string;
        phone: string;
        shopId: Id<"shops">;
      }>
    >;
    remove: FunctionReference<
      "mutation",
      "public",
      { customerId: Id<"customers"> },
      null
    >;
    update: FunctionReference<
      "mutation",
      "public",
      {
        customerId: Id<"customers">;
        name?: string;
        notes?: string;
        phone?: string;
      },
      null
    >;
  };
  orders: {
    create: FunctionReference<
      "mutation",
      "public",
      {
        customerId: Id<"customers">;
        dueAt?: number;
        notes?: string;
        totalAmount: number;
      },
      Id<"orders">
    >;
    listByDate: FunctionReference<
      "query",
      "public",
      {
        endDate: number;
        startDate: number;
        status?: "pending" | "ready" | "delivered" | "cancelled";
      },
      Array<{
        _creationTime: number;
        _id: Id<"orders">;
        createdAt: number;
        customerId: Id<"customers">;
        dueAt?: number;
        notes?: string;
        shopId: Id<"shops">;
        status: "pending" | "ready" | "delivered" | "cancelled";
        totalAmount: number;
      }>
    >;
    listTodayActive: FunctionReference<
      "query",
      "public",
      {},
      Array<{
        _creationTime: number;
        _id: Id<"orders">;
        createdAt: number;
        customerId: Id<"customers">;
        dueAt?: number;
        notes?: string;
        shopId: Id<"shops">;
        status: "pending" | "ready" | "delivered" | "cancelled";
        totalAmount: number;
      }>
    >;
    updateDetails: FunctionReference<
      "mutation",
      "public",
      {
        dueAt?: number;
        notes?: string;
        orderId: Id<"orders">;
        totalAmount?: number;
      },
      null
    >;
    updateStatus: FunctionReference<
      "mutation",
      "public",
      {
        orderId: Id<"orders">;
        status: "pending" | "ready" | "delivered" | "cancelled";
      },
      null
    >;
  };
  payments: {
    addPayment: FunctionReference<
      "mutation",
      "public",
      {
        amount: number;
        method: "cash" | "upi" | "card" | "other";
        orderId: Id<"orders">;
      },
      { paymentId: Id<"payments">; remainingBalance: number }
    >;
    listByOrder: FunctionReference<
      "query",
      "public",
      { orderId: Id<"orders"> },
      Array<{
        _creationTime: number;
        _id: Id<"payments">;
        amount: number;
        createdAt: number;
        method: "cash" | "upi" | "card" | "other";
        orderId: Id<"orders">;
        shopId: Id<"shops">;
      }>
    >;
    summaryForOrder: FunctionReference<
      "query",
      "public",
      { orderId: Id<"orders"> },
      {
        isFullyPaid: boolean;
        remainingBalance: number;
        totalAmount: number;
        totalPaid: number;
      }
    >;
  };
  users: {
    ensureOwner: FunctionReference<
      "mutation",
      "public",
      { shopName: string; userName: string },
      { profileId: Id<"profiles">; shopId: Id<"shops"> }
    >;
    getCurrentUser: FunctionReference<
      "query",
      "public",
      {},
      {
        _creationTime: number;
        _id: Id<"profiles">;
        email: string;
        name: string;
        role: "owner" | "staff";
        shopId?: Id<"shops">;
        userId: Id<"users">;
      } | null
    >;
    inviteStaff: FunctionReference<
      "mutation",
      "public",
      { email: string; name: string },
      Id<"profiles">
    >;
    linkStaffProfile: FunctionReference<
      "mutation",
      "public",
      {},
      {
        _creationTime: number;
        _id: Id<"profiles">;
        email: string;
        name: string;
        role: "owner" | "staff";
        shopId?: Id<"shops">;
        userId: Id<"users">;
      } | null
    >;
    listStaff: FunctionReference<
      "query",
      "public",
      {},
      Array<{
        _creationTime: number;
        _id: Id<"profiles">;
        email: string;
        name: string;
        role: "owner" | "staff";
        shopId?: Id<"shops">;
        userId: Id<"users">;
      }>
    >;
  };
};

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: {
  auth: {
    store: FunctionReference<
      "mutation",
      "internal",
      {
        args:
          | {
              generateTokens: boolean;
              sessionId?: Id<"authSessions">;
              type: "signIn";
              userId: Id<"users">;
            }
          | { type: "signOut" }
          | { refreshToken: string; type: "refreshSession" }
          | {
              allowExtraProviders: boolean;
              generateTokens: boolean;
              params: any;
              provider?: string;
              type: "verifyCodeAndSignIn";
              verifier?: string;
            }
          | { type: "verifier" }
          | { signature: string; type: "verifierSignature"; verifier: string }
          | {
              profile: any;
              provider: string;
              providerAccountId: string;
              signature: string;
              type: "userOAuth";
            }
          | {
              accountId?: Id<"authAccounts">;
              allowExtraProviders: boolean;
              code: string;
              email?: string;
              expirationTime: number;
              phone?: string;
              provider: string;
              type: "createVerificationCode";
            }
          | {
              account: { id: string; secret?: string };
              profile: any;
              provider: string;
              shouldLinkViaEmail?: boolean;
              shouldLinkViaPhone?: boolean;
              type: "createAccountFromCredentials";
            }
          | {
              account: { id: string; secret?: string };
              provider: string;
              type: "retrieveAccountWithCredentials";
            }
          | {
              account: { id: string; secret: string };
              provider: string;
              type: "modifyAccount";
            }
          | {
              except?: Array<Id<"authSessions">>;
              type: "invalidateSessions";
              userId: Id<"users">;
            };
      },
      any
    >;
  };
  emails: {
    sendContactEmails: FunctionReference<
      "mutation",
      "internal",
      { message: string; visitorEmail: string; visitorName: string },
      any
    >;
  };
};

export declare const components: {
  resend: {
    lib: {
      cancelEmail: FunctionReference<
        "mutation",
        "internal",
        { emailId: string },
        null
      >;
      cleanupAbandonedEmails: FunctionReference<
        "mutation",
        "internal",
        { olderThan?: number },
        null
      >;
      cleanupOldEmails: FunctionReference<
        "mutation",
        "internal",
        { olderThan?: number },
        null
      >;
      createManualEmail: FunctionReference<
        "mutation",
        "internal",
        {
          from: string;
          headers?: Array<{ name: string; value: string }>;
          replyTo?: Array<string>;
          subject: string;
          to: Array<string> | string;
        },
        string
      >;
      get: FunctionReference<
        "query",
        "internal",
        { emailId: string },
        {
          bcc?: Array<string>;
          bounced?: boolean;
          cc?: Array<string>;
          clicked?: boolean;
          complained: boolean;
          createdAt: number;
          deliveryDelayed?: boolean;
          errorMessage?: string;
          failed?: boolean;
          finalizedAt: number;
          from: string;
          headers?: Array<{ name: string; value: string }>;
          html?: string;
          opened: boolean;
          replyTo: Array<string>;
          resendId?: string;
          segment: number;
          status:
            | "waiting"
            | "queued"
            | "cancelled"
            | "sent"
            | "delivered"
            | "delivery_delayed"
            | "bounced"
            | "failed";
          subject?: string;
          template?: {
            id: string;
            variables?: Record<string, string | number>;
          };
          text?: string;
          to: Array<string>;
        } | null
      >;
      getStatus: FunctionReference<
        "query",
        "internal",
        { emailId: string },
        {
          bounced: boolean;
          clicked: boolean;
          complained: boolean;
          deliveryDelayed: boolean;
          errorMessage: string | null;
          failed: boolean;
          opened: boolean;
          status:
            | "waiting"
            | "queued"
            | "cancelled"
            | "sent"
            | "delivered"
            | "delivery_delayed"
            | "bounced"
            | "failed";
        } | null
      >;
      handleEmailEvent: FunctionReference<
        "mutation",
        "internal",
        { event: any },
        null
      >;
      sendEmail: FunctionReference<
        "mutation",
        "internal",
        {
          bcc?: Array<string>;
          cc?: Array<string>;
          from: string;
          headers?: Array<{ name: string; value: string }>;
          html?: string;
          options: {
            apiKey: string;
            initialBackoffMs: number;
            onEmailEvent?: { fnHandle: string };
            retryAttempts: number;
            testMode: boolean;
          };
          replyTo?: Array<string>;
          subject?: string;
          template?: {
            id: string;
            variables?: Record<string, string | number>;
          };
          text?: string;
          to: Array<string>;
        },
        string
      >;
      updateManualEmail: FunctionReference<
        "mutation",
        "internal",
        {
          emailId: string;
          errorMessage?: string;
          resendId?: string;
          status:
            | "waiting"
            | "queued"
            | "cancelled"
            | "sent"
            | "delivered"
            | "delivery_delayed"
            | "bounced"
            | "failed";
        },
        null
      >;
    };
  };
};
