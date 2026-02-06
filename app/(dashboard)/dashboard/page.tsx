"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useState } from "react";
import { Id } from "../../../convex/_generated/dataModel";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  ready: "bg-blue-100 text-blue-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function DashboardPage() {
  const orders = useQuery(api.orders.listTodayActive);
  const customers = useQuery(api.customers.list, {});
  const updateStatus = useMutation(api.orders.updateStatus);
  const addPayment = useMutation(api.payments.addPayment);

  const [paymentModal, setPaymentModal] = useState<{
    orderId: Id<"orders">;
    totalAmount: number;
  } | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "cash" | "upi" | "card" | "other"
  >("cash");

  function getCustomerName(customerId: Id<"customers">) {
    const customer = customers?.find((c) => c._id === customerId);
    return customer?.name ?? "Unknown";
  }

  async function handleStatusChange(
    orderId: Id<"orders">,
    newStatus: "pending" | "ready" | "delivered" | "cancelled",
  ) {
    await updateStatus({ orderId, status: newStatus });
  }

  async function handleAddPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentModal) return;

    try {
      await addPayment({
        orderId: paymentModal.orderId,
        amount: parseFloat(paymentAmount),
        method: paymentMethod,
      });
      setPaymentModal(null);
      setPaymentAmount("");
    } catch (err: any) {
      alert(err.message);
    }
  }

  if (orders === undefined) {
    return <p className="text-zinc-500">Loading today&apos;s orders...</p>;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-900">
          Today&apos;s Orders
        </h1>
        <span className="rounded-full bg-zinc-100 px-3 py-1 text-sm text-zinc-600">
          {orders.length} active order{orders.length !== 1 ? "s" : ""}
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-12 text-center">
          <p className="text-zinc-500">No active orders for today.</p>
          <p className="mt-1 text-sm text-zinc-400">
            Create a new order from the Orders page.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {orders.map((order) => (
            <OrderCard
              key={order._id}
              order={order}
              customerName={getCustomerName(order.customerId)}
              onStatusChange={handleStatusChange}
              onPayment={() =>
                setPaymentModal({
                  orderId: order._id,
                  totalAmount: order.totalAmount,
                })
              }
            />
          ))}
        </div>
      )}

      {/* Quick Payment Modal */}
      {paymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-lg">
            <h3 className="mb-4 text-lg font-semibold text-zinc-900">
              Add Payment
            </h3>
            <form onSubmit={handleAddPayment} className="flex flex-col gap-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-zinc-700">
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
                  placeholder={`Max: ${paymentModal.totalAmount}`}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-zinc-700">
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
                  onClick={() => setPaymentModal(null)}
                  className="flex-1 rounded-md border border-zinc-300 py-2 text-sm text-zinc-600 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-md bg-zinc-900 py-2 text-sm font-medium text-white hover:bg-zinc-800"
                >
                  Add Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function OrderCard({
  order,
  customerName,
  onStatusChange,
  onPayment,
}: {
  order: {
    _id: Id<"orders">;
    status: string;
    totalAmount: number;
    notes?: string;
    createdAt: number;
  };
  customerName: string;
  onStatusChange: (
    orderId: Id<"orders">,
    status: "pending" | "ready" | "delivered" | "cancelled",
  ) => void;
  onPayment: () => void;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between">
        <div>
          <p className="font-medium text-zinc-900">{customerName}</p>
          <p className="text-xs text-zinc-400">
            {new Date(order.createdAt).toLocaleTimeString()}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLORS[order.status]}`}
        >
          {order.status}
        </span>
      </div>

      <p className="mb-1 text-lg font-semibold text-zinc-900">
        ₹{order.totalAmount.toFixed(2)}
      </p>

      {order.notes && (
        <p className="mb-3 text-sm text-zinc-500">{order.notes}</p>
      )}

      <div className="flex flex-wrap gap-2">
        {order.status === "pending" && (
          <button
            onClick={() => onStatusChange(order._id, "ready")}
            className="rounded-md bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
          >
            Mark Ready
          </button>
        )}
        {order.status === "ready" && (
          <button
            onClick={() => onStatusChange(order._id, "delivered")}
            className="rounded-md bg-green-50 px-3 py-1 text-xs font-medium text-green-700 hover:bg-green-100"
          >
            Mark Delivered
          </button>
        )}
        {(order.status === "pending" || order.status === "ready") && (
          <>
            <button
              onClick={() => onStatusChange(order._id, "cancelled")}
              className="rounded-md bg-red-50 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
            >
              Cancel
            </button>
            <button
              onClick={onPayment}
              className="rounded-md bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-200"
            >
              + Payment
            </button>
          </>
        )}
      </div>
    </div>
  );
}
