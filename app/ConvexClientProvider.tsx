"use client";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import { ReactNode } from "react";

const convex = new ConvexReactClient(
  process.env.NEXT_PUBLIC_CONVEX_URL as string,
);

// TEMPORARY FIX: Force in-memory storage to ignore the "poisoned" token in localStorage
// This stops the "No auth provider found" loop by acting as if the user is logged out.
const memoryStorage = {
  getItem: () => null,
  setItem: () => { },
  removeItem: () => { },
};

export default function ConvexClientProvider({
  children,
}: {
  children: ReactNode;
}) {

  return (
    <ConvexAuthProvider client={convex} storage={memoryStorage}>
      {children}
    </ConvexAuthProvider>
  );
}
