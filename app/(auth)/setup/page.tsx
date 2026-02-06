"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SetupPage() {
  const router = useRouter();
  const currentUser = useQuery(api.users.getCurrentUser);
  const ensureOwner = useMutation(api.users.ensureOwner);
  const linkStaff = useMutation(api.users.linkStaffProfile);
  const [shopName, setShopName] = useState("");
  const [userName, setUserName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If user already has a profile with a shop, redirect to dashboard
    if (currentUser && currentUser.shopId) {
      router.push("/dashboard");
    }
  }, [currentUser, router]);

  useEffect(() => {
    // Try to link as staff first (if invited by owner)
    async function tryLinkStaff() {
      if (currentUser === null) {
        try {
          const linked = await linkStaff();
          if (linked && linked.shopId) {
            router.push("/dashboard");
          }
        } catch {
          // Not a staff invite, continue with owner setup
        }
      }
    }
    tryLinkStaff();
  }, [currentUser, linkStaff, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await ensureOwner({ shopName, userName });
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to set up shop");
    } finally {
      setLoading(false);
    }
  }

  if (currentUser === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <p className="text-zinc-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50">
      <div className="w-full max-w-sm rounded-lg bg-white p-8 shadow-md">
        <h1 className="mb-2 text-center text-2xl font-bold text-zinc-900">
          Welcome!
        </h1>
        <p className="mb-6 text-center text-sm text-zinc-500">
          Set up your shop to get started
        </p>

        {error && (
          <div className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label
              htmlFor="userName"
              className="mb-1 block text-sm font-medium text-zinc-700"
            >
              Your Name
            </label>
            <input
              id="userName"
              type="text"
              required
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              placeholder="Your full name"
            />
          </div>

          <div>
            <label
              htmlFor="shopName"
              className="mb-1 block text-sm font-medium text-zinc-700"
            >
              Shop Name
            </label>
            <input
              id="shopName"
              type="text"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              placeholder="e.g. My Kirana Store"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-zinc-900 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {loading ? "Setting up..." : "Create Shop"}
          </button>
        </form>
      </div>
    </div>
  );
}
