"use client";

import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";

export function useCurrentUser() {
  const user = useQuery(api.users.getCurrentUser);

  return {
    user,
    isLoading: user === undefined,
    isAuthenticated: user !== null && user !== undefined,
    isOwner: user?.role === "owner",
    isStaff: user?.role === "staff",
    shopId: user?.shopId,
  };
}
