import React, { useState, useEffect, useMemo, useCallback } from "react"
import { operationsApi } from "../lib/operationsApi"
import { FullPageLayout } from "../components/FullPageLayout"
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  ShoppingBag,
  AlertCircle,
  TrendingUp,
} from "lucide-react"
import {
  Order,
  OrderSummary,
  OrderStatus,
  STATUS_FLOW,
  formatCurrency,
  formatDate,
  getFlowIndex,
  getNextStatuses,
  isActionableStatus,
} from "../lib/orders"
import {
  OrderCard,
  OrderDetailDrawer,
  OrderSummaryStrip,
  EmptyState,
  StatusBadge,
  OrderStepper,
} from "../components/orders/OrderComponents"

const FILTER_OPTIONS = [
  { value: "", label: "All Orders" },
  { value: "active", label: "Active" },
  { value: "action", label: "Needs Action" },
  { value: "ready", label: "Ready for Pickup" },
  { value: "completed", label: "Completed" },
] as const

type FilterValue = typeof FILTER_OPTIONS[number]["value"]

export function FarmerOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<FilterValue>("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [isActionLoading, setIsActionLoading] = useState(false)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        ...(filter === "action" && { status: "requested" }),
        ...(filter === "ready" && { status: "ready" }),
        ...(filter === "completed" && { status: "completed" }),
        ...(filter === "active" && {
          status: "requested,confirmed,processing,ready,out_for_delivery",
        }),
      })
      const result = await operationsApi<{ data: { items: Order[]; total: number; pages: number } }>(`/orders?${params}`)
      setOrders(result.data?.items || [])
      setTotalPages(result.data?.pages || 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load orders")
    } finally {
      setLoading(false)
    }
  }, [page, filter])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  const handleAction = async (order: Order, action: string, data?: any) => {
    setIsActionLoading(true)
    try {
      if (action === "reject") {
        await operationsApi(`/orders/${order._id}/status`, "PATCH", {
          status: "rejected",
          reason: data?.reason,
        })
      } else if (action === "propose_collection") {
        // handled in customer page
      } else if (action === "complete") {
        await operationsApi(`/orders/${order._id}/arrangement`, "PATCH", {
          status: "completed",
        })
      } else {
        await operationsApi(`/orders/${order._id}/status`, "PATCH", {
          status: action,
        })
      }
      await fetchOrders()
      if (selectedOrder?._id === order._id) {
        const updated = await operationsApi<{ data: Order }>(`/orders/${order._id}`)
        setSelectedOrder(updated.data)
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to update order")
    } finally {
      setIsActionLoading(false)
    }
  }

  const handleSendMessage = async (orderId: string, text: string) => {
    try {
      await operationsApi(`/orders/${orderId}/messages`, "POST", { text })
      const updated = await operationsApi<{ data: Order }>(`/orders/${orderId}`)
      setSelectedOrder(updated.data)
      await fetchOrders()
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to send message")
    }
  }

  const filteredOrders = useMemo(() => {
    if (!search) return orders
    const q = search.toLowerCase()
    return orders.filter(
      (o) =>
        o.productId?.title?.toLowerCase().includes(q) ||
        o.customerId?.fullName?.toLowerCase().includes(q) ||
        o._id.toLowerCase().includes(q),
    )
  }, [orders, search])

  const summary = useMemo((): OrderSummary => {
    const active = orders.filter(
      (o) =>
        STATUS_FLOW.includes(o.status as any) &&
        getFlowIndex(o.status) < STATUS_FLOW.length - 1,
    ).length
    const awaitingAction = orders.filter((o) => o.status === "requested").length
    const readyForPickup = orders.filter(
      (o) => o.status === "ready" || o.status === "out_for_delivery",
    ).length
    const completed = orders.filter((o) => o.status === "completed")
    return {
      activeOrders: active,
      awaitingAction,
      readyForPickup,
      completedValue: completed.reduce((sum, o) => sum + o.totalAmount, 0),
      completedCount: completed.length,
    }
  }, [orders])

  return (
    <FullPageLayout
      title="Orders"
      subtitle="Track and manage all incoming orders"
      activeHref="/farmer/orders"
    >
      <div className="space-y-5 pb-8 lg:pb-12">
        {/* Summary Pulse Strip */}
        <OrderSummaryStrip
          summary={summary}
          role="farmer"
          onFilterClick={(f) => {
            setFilter(f as FilterValue)
            setPage(1)
          }}
          activeFilter={filter}
        />

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 bg-white border border-slate-200 rounded-2xl p-3">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="search"
              placeholder="Search orders by product, customer, ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm pl-10 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100 transition"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value as FilterValue)
              setPage(1)
            }}
            className="w-full sm:w-auto min-w-[150px] rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100 transition appearance-none"
          >
            {FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="space-y-3" role="status" aria-label="Loading orders">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="animate-pulse rounded-2xl border border-slate-200 p-5"
              >
                <div className="h-5 bg-slate-200 rounded w-3/4 mb-3" />
                <div className="h-4 bg-slate-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <EmptyState
            role="farmer"
            onCTA={() => (window.location.href = "/farmer/market")}
          />
        ) : (
          <div className="space-y-3" role="list" aria-label="Orders">
            {filteredOrders.map((order) => (
              <OrderCard
                key={order._id}
                order={order}
                role="farmer"
                onView={setSelectedOrder}
                onAction={handleAction}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 transition"
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="px-4 text-sm font-medium text-slate-700">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || loading}
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 transition"
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}

        {/* Order Detail Drawer */}
        <OrderDetailDrawer
          order={selectedOrder}
          role="farmer"
          onClose={() => setSelectedOrder(null)}
          onAction={handleAction}
          onSendMessage={handleSendMessage}
          isLoading={isActionLoading}
        />
      </div>
    </FullPageLayout>
  )
}
