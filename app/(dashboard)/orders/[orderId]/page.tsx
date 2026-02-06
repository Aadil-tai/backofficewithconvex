"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  ready: "bg-blue-100 text-blue-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.orderId as Id<"orders">;

  // Fetch the order via listByDate with a wide range (we'll filter client-side)
  const allOrders = useQuery(api.orders.listByDate, {
    startDate: 0,
    endDate: Date.now() + 365 * 24 * 60 * 60 * 1000,
  });
  const order = allOrders?.find((o) => o._id === orderId);

  const customers = useQuery(api.customers.list, {});
  const payments = useQuery(api.payments.listByOrder, { orderId });
  const summary = useQuery(api.payments.summaryForOrder, { orderId });

  const updateStatus = useMutation(api.orders.updateStatus);
  const updateDetails = useMutation(api.orders.updateDetails);
  const addPayment = useMutation(api.payments.addPayment);

  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "cash" | "upi" | "card" | "other"
  >("cash");

  const [editing, setEditing] = useState(false);
  const [editNotes, setEditNotes] = useState("");
  const [editAmount, setEditAmount] = useState("");

  if (allOrders === undefined || payments === undefined) {
    return <p className="text-zinc-500">Loading order details...</p>;
  }

  if (!order) {
    return (
      <div className="text-center">
        <p className="text-zinc-500">Order not found.</p>
        <Link
          href="/orders"
          className="mt-2 inline-block text-sm text-zinc-900 hover:underline"
        >
          ← Back to Orders
        </Link>
      </div>
    );
  }

  const customer = customers?.find((c) => c._id === order.customerId);

  async function handleStatusChange(
    newStatus: "pending" | "ready" | "delivered" | "cancelled",
  ) {
    await updateStatus({ orderId, status: newStatus });
  }

  async function handleAddPayment(e: React.FormEvent) {
    e.preventDefault();
    try {
      await addPayment({
        orderId,
        amount: parseFloat(paymentAmount),
        method: paymentMethod,
      });
      setShowPaymentForm(false);
      setPaymentAmount("");
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function handleSaveDetails() {
    try {
      await updateDetails({
        orderId,
        notes: editNotes,
        totalAmount: parseFloat(editAmount),
      });
      setEditing(false);
    } catch (err: any) {
      alert(err.message);
    }
  }

  return (
    <div>
      <Link
        href="/orders"
        className="mb-4 inline-block text-sm text-zinc-500 hover:text-zinc-900"
      >
        ← Back to Orders
      </Link>

      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Order Details</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Customer: {customer?.name ?? "Unknown"} ({customer?.phone ?? "—"})
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-sm font-medium ${STATUS_COLORS[order.status]}`}
        >
          {order.status}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Order Info */}
        <div className="rounded-lg border border-zinc-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-zinc-900">
            Order Info
          </h2>

          {!editing ? (
            <>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Amount</dt>
                  <dd className="font-medium text-zinc-900">
                    ₹{order.totalAmount.toFixed(2)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Created</dt>
                  <dd className="text-zinc-900">
                    {new Date(order.createdAt).toLocaleString()}
                  </dd>
                </div>
                {order.dueAt && (
                  <div className="flex justify-between">
                    <dt className="text-zinc-500">Due</dt>
                    <dd className="text-zinc-900">
                      {new Date(order.dueAt).toLocaleDateString()}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Notes</dt>
                  <dd className="text-zinc-900">{order.notes ?? "—"}</dd>
                </div>
              </dl>
              <button
                onClick={() => {
                  setEditNotes(order.notes ?? "");
                  setEditAmount(order.totalAmount.toString());
                  setEditing(true);
                }}
                className="mt-4 text-sm text-zinc-500 hover:text-zinc-900"
              >
                Edit Details
              </button>
            </>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Notes
                </label>
                <textarea
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  rows={2}
                  className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setEditing(false)}
                  className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-600"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveDetails}
                  className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white"
                >
                  Save
                </button>
              </div>
            </div>
          )}

          {/* Status Actions */}
          <div className="mt-6 flex flex-wrap gap-2 border-t border-zinc-100 pt-4">
            {order.status === "pending" && (
              <button
                onClick={() => handleStatusChange("ready")}
                className="rounded-md bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700 hover:bg-blue-100"
              >
                Mark Ready
              </button>
            )}
            {order.status === "ready" && (
              <button
                onClick={() => handleStatusChange("delivered")}
                className="rounded-md bg-green-50 px-3 py-1.5 text-sm font-medium text-green-700 hover:bg-green-100"
              >
                Mark Delivered
              </button>
            )}
            {(order.status === "pending" || order.status === "ready") && (
              <button
                onClick={() => handleStatusChange("cancelled")}
                className="rounded-md bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100"
              >
                Cancel Order
              </button>
            )}
          </div>
        </div>

        {/* Payments */}
        <div className="rounded-lg border border-zinc-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-zinc-900">Payments</h2>
            <button
              onClick={() => setShowPaymentForm(true)}
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-800"
            >
              + Add Payment
            </button>
          </div>

          {/* Summary */}
          {summary && (
            <div
              className={`mb-4 rounded-md p-3 ${summary.isFullyPaid ? "bg-green-50" : "bg-yellow-50"}`}
            >
              <div className="flex justify-between text-sm">
                <span className="text-zinc-600">Total</span>
                <span className="font-medium">
                  ₹{summary.totalAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-600">Paid</span>
                <span className="font-medium text-green-700">
                  ₹{summary.totalPaid.toFixed(2)}
                </span>
              </div>
              <div className="mt-1 flex justify-between border-t border-zinc-200 pt-1 text-sm">
                <span className="font-medium text-zinc-900">Remaining</span>
                <span
                  className={`font-bold ${summary.isFullyPaid ? "text-green-700" : "text-red-600"}`}
                >
                  ₹{summary.remainingBalance.toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {/* Payment List */}
          {payments.length === 0 ? (
            <p className="text-sm text-zinc-500">No payments yet.</p>
          ) : (
            <div className="space-y-2">
              {payments.map((payment) => (
                <div
                  key={payment._id}
                  className="flex items-center justify-between rounded-md border border-zinc-100 p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-zinc-900">
                      ₹{payment.amount.toFixed(2)}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {payment.method} &middot;{" "}
                      {new Date(payment.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add Payment Form */}
          {showPaymentForm && (
            <form
              onSubmit={handleAddPayment}
              className="mt-4 space-y-3 border-t border-zinc-100 pt-4"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                  placeholder={
                    summary
                      ? `Remaining: ₹${summary.remainingBalance.toFixed(2)}`
                      : ""
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowPaymentForm(false)}
                  className="flex-1 rounded-md border border-zinc-300 py-2 text-sm text-zinc-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-md bg-zinc-900 py-2 text-sm font-medium text-white"
                >
                  Add
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
