import React from "react"
import {
  Clock,
  CheckCircle2,
  Loader2,
  Package,
  Truck,
  XCircle,
  AlertCircle,
  MapPin,
  MessageSquare,
  DollarSign,
  TrendingUp,
  ShoppingBag,
} from "lucide-react"
import {
  Order,
  OrderStatus,
  STATUS_LABELS,
  STATUS_COLORS,
  STATUS_FLOW,
  formatCurrency,
  formatDate,
  getFlowIndex,
  getNextStatuses,
} from "../../lib/orders"

interface OrderStepperProps {
  currentStatus: OrderStatus
  role: "farmer" | "customer"
  compact?: boolean
  showLabels?: boolean
  className?: string
}

const ICONS: Record<string, React.ComponentType<{
  size?: number
  className?: string
}>> = {
  Clock,
  CheckCircle2,
  Loader2,
  Package,
  Truck,
  XCircle,
  AlertCircle,
}

const FLOW_LABELS: Record<string, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  processing: "Processing",
  ready: "Ready",
  out_for_delivery: "Out for Delivery",
  completed: "Completed",
}

const CUSTOMER_FLOW = [
  "requested",
  "confirmed",
  "processing",
  "ready",
  "completed",
] as const

export function OrderStepper({
  currentStatus,
  role,
  compact = false,
  showLabels = true,
  className = "",
}: OrderStepperProps) {
  const flow = role === "farmer" ? STATUS_FLOW : CUSTOMER_FLOW
  const currentIndex = flow.indexOf(currentStatus as typeof flow[number])
  const isCompleted = currentIndex >= flow.length - 1

  return (
    <div
      className={`flex items-center gap-1 ${
        compact ? "text-[10px]" : "text-xs"
      } ${className}`}
    >
      {flow.map((status, idx) => {
        const isActive = currentIndex >= idx
        const isCurrent = currentIndex === idx
        const Icon = ICONS[status] || Clock
        const label = FLOW_LABELS[status] || status

        return (
          <React.Fragment key={status}>
            <div className="flex items-center gap-1">
              <div className="relative flex items-center justify-center">
                <div
                  className={`w-${compact ? "6" : "8"} h-${
                    compact ? "6" : "8"
                  } rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                    isActive
                      ? "bg-emerald-600 border-emerald-600 text-white shadow-[0_0_0_2px_rgba(16,185,129,0.3)]"
                      : "bg-slate-100 border-slate-200 text-slate-400"
                  } ${
                    isCurrent && !isCompleted
                      ? "animate-pulse ring-2 ring-emerald-600/30"
                      : ""
                  }`}
                >
                  {isCurrent && !isCompleted ? (
                    <Loader2
                      size={compact ? 10 : 12}
                      className="animate-spin"
                    />
                  ) : isActive ? (
                    <CheckCircle2 size={compact ? 10 : 12} />
                  ) : (
                    <Icon size={compact ? 10 : 12} />
                  )}
                </div>
                {isActive && idx < flow.length - 1 && (
                  <div
                    className={`absolute left-full w-8 h-0.5 -translate-y-1/2 top-1/2 ${
                      isCurrent
                        ? "bg-emerald-600"
                        : idx < currentIndex
                          ? "bg-emerald-600"
                          : "bg-slate-200"
                    }`}
                  />
                )}
              </div>
              {showLabels && !compact && (
                <span
                  className={`whitespace-nowrap font-medium transition-colors ${
                    isActive ? "text-emerald-700" : "text-slate-400"
                  }`}
                >
                  {label}
                </span>
              )}
            </div>
          </React.Fragment>
        )
      })}
    </div>
  )
}

interface StatusBadgeProps {
  status: OrderStatus
  size?: "sm" | "md" | "lg"
  showIcon?: boolean
  className?: string
}

export function StatusBadge({
  status,
  size = "md",
  showIcon = true,
  className = "",
}: StatusBadgeProps) {
  const Icon = ICONS[status] || Clock
  const colorClass =
    STATUS_COLORS[status] || "bg-slate-100 text-slate-800 border-slate-200"
  const label = STATUS_LABELS[status] || status

  const sizeClasses = {
    sm: "px-2 py-0.5 text-[10px]",
    md: "px-2.5 py-1 text-xs",
    lg: "px-3 py-1.5 text-sm",
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-bold border ${sizeClasses[size]} ${colorClass} ${className}`}
    >
      {showIcon && <Icon size={size === "sm" ? 9 : size === "md" ? 10 : 12} />}
      {label}
    </span>
  )
}

interface SummaryCardProps {
  icon: React.ComponentType<{ size?: number; className?: string }>
  label: string
  value: string | number
  trend?: string
  trendUp?: boolean
  color?: "emerald" | "blue" | "amber" | "purple" | "rose"
  className?: string
}

export function SummaryCard({
  icon: Icon,
  label,
  value,
  trend,
  trendUp,
  color = "emerald",
  className = "",
}: SummaryCardProps) {
  const colorClasses = {
    emerald: "bg-emerald-50 border-emerald-100 text-emerald-700",
    blue: "bg-blue-50 border-blue-100 text-blue-700",
    amber: "bg-amber-50 border-amber-100 text-amber-700",
    purple: "bg-purple-50 border-purple-100 text-purple-700",
    rose: "bg-rose-50 border-rose-100 text-rose-700",
  }

  return (
    <div
      className={`flex items-center gap-3 rounded-xl border p-4 ${colorClasses[color]} ${className}`}
    >
      <div className="p-2 rounded-lg bg-white/70">
        <Icon
          size={20}
          className={colorClasses[color]
            .replace("bg-", "text-")
            .replace("border-", "")
            .replace("text-", "")}
        />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">
          {label}
        </p>
        <p className="text-lg font-extrabold truncate">{value}</p>
        {trend && (
          <p
            className={`text-[10px] font-semibold flex items-center gap-1 ${
              trendUp ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            <TrendingUp
              size={9}
              className={trendUp ? "rotate-0" : "rotate-180"}
            />
            {trend}
          </p>
        )}
      </div>
    </div>
  )
}

interface EmptyStateProps {
  role: "farmer" | "customer"
  onCTA: () => void
  className?: string
}

export function EmptyState({ role, onCTA, className = "" }: EmptyStateProps) {
  return (
    <div
      className={`rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 p-8 sm:p-12 text-center ${className}`}
    >
      <div className="mx-auto mb-6 w-20 h-20 rounded-2xl bg-emerald-50 flex items-center justify-center">
        <ShoppingBag size={32} className="text-emerald-600" />
      </div>
      <h3 className="text-lg font-bold text-slate-900 mb-2">
        {role === "farmer" ? "No Orders Yet" : "No Orders Yet"}
      </h3>
      <p className="text-slate-500 mb-6 max-w-sm mx-auto">
        {role === "farmer"
          ? "Start selling your harvest! List your products on the marketplace and customers will place orders here."
          : "You haven't requested any orders yet. Explore fresh produce from local farmers and place your first order."}
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          onClick={onCTA}
          className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 transition min-h-[48px] flex items-center justify-center gap-2"
        >
          <ShoppingBag size={18} />
          {role === "farmer" ? "List Your Harvest" : "Explore Market"}
        </button>
        <button className="w-full sm:w-auto px-6 py-3 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold text-sm hover:bg-slate-50 transition min-h-[48px]">
          {role === "farmer" ? "View Marketplace" : "Browse Products"}
        </button>
      </div>
      <p className="mt-4 text-[11px] text-slate-400">
        {role === "farmer"
          ? "Tip: Add multiple photos, set competitive prices, and update stock regularly to attract more buyers."
          : "Tip: Filter by distance, category, or price to find the best deals near you."}
      </p>
    </div>
  )
}

interface OrderSummaryStripProps {
  summary: {
    activeOrders: number
    awaitingAction: number
    readyForPickup: number
    completedValue: number
    completedCount: number
  }
  role: "farmer" | "customer"
  onFilterClick?: (filter: string) => void
  activeFilter?: string
  className?: string
}

export function OrderSummaryStrip({
  summary,
  role,
  onFilterClick,
  activeFilter,
  className = "",
}: OrderSummaryStripProps) {
  const chips = [
    {
      id: "active",
      label: "Active",
      count: summary.activeOrders,
      color: "blue",
    },
    {
      id: "action",
      label: "Needs Action",
      count: summary.awaitingAction,
      color: "amber",
    },
    {
      id: "ready",
      label: "Ready for Pickup",
      count: summary.readyForPickup,
      color: "emerald",
    },
    {
      id: "completed",
      label: "Completed",
      count: summary.completedCount,
      color: "purple",
      value: formatCurrency(summary.completedValue),
    },
  ]

  return (
    <div
      className={`rounded-2xl bg-white border border-slate-200 p-4 gap-3 ${className}`}
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {chips.map((chip) => (
          <button
            key={chip.id}
            onClick={() => onFilterClick?.(chip.id)}
            className={`relative rounded-xl border p-3 transition-all min-h-[80px] flex flex-col justify-between ${
              activeFilter === chip.id
                ? "border-emerald-400 bg-emerald-50 shadow-[0_0_0_2px_rgba(16,185,129,0.2)]"
                : "border-slate-200 hover:border-emerald-300 hover:bg-slate-50"
            }`}
            style={{ touchAction: "manipulation" }}
          >
            <div className="flex items-center gap-2">
              <div
                className={`p-2 rounded-lg ${
                  {
                    blue: "bg-blue-100 text-blue-700",
                    amber: "bg-amber-100 text-amber-700",
                    emerald: "bg-emerald-100 text-emerald-700",
                    purple: "bg-purple-100 text-purple-700",
                    rose: "bg-rose-100 text-rose-700",
                  }[chip.color]
                }`}
              >
                {chip.id === "active" && <ShoppingBag size={16} />}
                {chip.id === "action" && <AlertCircle size={16} />}
                {chip.id === "ready" && <Package size={16} />}
                {chip.id === "completed" && <CheckCircle2 size={16} />}
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {chip.label}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-extrabold text-slate-900">
                {chip.count}
              </span>
              {chip.value && (
                <span className="text-xs font-semibold text-emerald-700">
                  {chip.value}
                </span>
              )}
            </div>
            {activeFilter === chip.id && (
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-1 bg-emerald-600 rounded-t-full" />
            )}
          </button>
        ))}
      </div>
    </div>
  )
}

interface OrderCardProps {
  order: Order
  role: "farmer" | "customer"
  onView: (order: Order) => void
  onAction?: (order: Order, action: string) => void
  className?: string
}

const DELIVERY_ICONS = {
  pickup: MapPin,
  delivery: Truck,
  meetup: MessageSquare,
}

export function OrderCard({
  order,
  role,
  onView,
  onAction,
  className = "",
}: OrderCardProps) {
  const nextStatuses = getNextStatuses(order.status)
  const isActionable =
    nextStatuses.length > 0 ||
    order.status === "rejected" ||
    order.status === "cancelled"
  const DeliveryIcon = DELIVERY_ICONS[order.deliveryMethod] || Truck

  return (
    <article
      className={`group rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm transition-all duration-200 hover:border-emerald-200 hover:shadow-md cursor-pointer ${className}`}
      onClick={() => onView(order)}
      style={{ touchAction: "manipulation" }}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="font-mono text-xs text-slate-500">
              #{order._id.slice(-8)}
            </span>
            <StatusBadge status={order.status} size="sm" />
            {order.paymentStatus !== "paid" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                <DollarSign size={9} />
                {order.paymentStatus.replace("_", " ")}
              </span>
            )}
          </div>

          <OrderStepper
            currentStatus={order.status}
            role={role}
            compact
            showLabels={false}
            className="mb-2"
          />

          <h4 className="font-bold text-slate-900 truncate mb-1 group-hover:text-emerald-700 transition">
            {order.productId?.title}
          </h4>
          <p className="text-sm text-slate-500 mb-2">
            {order.quantity} {order.unit} • {formatCurrency(order.totalAmount)}
          </p>

          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <span className="flex items-center gap-1">
              <MessageSquare size={13} /> {order.messages?.length || 0} messages
            </span>
            <span className="flex items-center gap-1">
              <MapPin size={13} />{" "}
              {order.customerId?.sector || order.farmerId?.sector},{" "}
              {order.customerId?.district || order.farmerId?.district}
            </span>
            <span className="flex items-center gap-1">
              <DeliveryIcon size={13} /> {order.deliveryMethod}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-3 sm:ml-4">
          <div className="text-right">
            <p className="font-bold text-emerald-700">
              {formatCurrency(order.unitPrice)} / {order.unit}
            </p>
            <p className="text-xs text-slate-500">
              {formatDate(order.createdAt)}
            </p>
          </div>

          {isActionable && role === "farmer" && (
            <div className="flex flex-col gap-1 w-full sm:w-auto">
              {nextStatuses.slice(0, 2).map((nextStatus) => (
                <button
                  key={nextStatus}
                  onClick={(e) => {
                    e.stopPropagation()
                    onAction?.(order, nextStatus)
                  }}
                  className="w-full sm:w-auto px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 rounded-lg border border-emerald-200 transition text-center"
                >
                  {STATUS_LABELS[nextStatus]}
                </button>
              ))}
              {order.status !== "rejected" && order.status !== "cancelled" && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onAction?.(order, "reject")
                  }}
                  className="w-full sm:w-auto px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg border border-rose-200 transition text-center"
                >
                  Reject
                </button>
              )}
            </div>
          )}

          {role === "customer" &&
            (order.status === "approved" ||
              order.status === "confirmed" ||
              order.status === "processing" ||
              order.status === "ready") && (
              <div className="flex flex-col gap-1 w-full sm:w-auto">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onAction?.(order, "propose_collection")
                  }}
                  className="w-full sm:w-auto px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 rounded-lg border border-slate-200 transition text-center"
                >
                  Propose Collection
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onAction?.(order, "complete")
                  }}
                  className="w-full sm:w-auto px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition text-center"
                >
                  Mark Completed
                </button>
              </div>
            )}
        </div>
      </div>
    </article>
  )
}

interface OrderDetailDrawerProps {
  order: Order | null
  role: "farmer" | "customer"
  onClose: () => void
  onAction: (order: Order, action: string, data?: any) => void
  onSendMessage: (orderId: string, text: string) => void
  isLoading?: boolean
}

export function OrderDetailDrawer({
  order,
  role,
  onClose,
  onAction,
  onSendMessage,
  isLoading = false,
}: OrderDetailDrawerProps) {
  if (!order) return null

  const nextStatuses = getNextStatuses(order.status)
  const isActionable = nextStatuses.length > 0 && role === "farmer"

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 lg:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] lg:max-h-[80vh] bg-white rounded-t-2xl lg:rounded-2xl shadow-xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-detail-title"
      >
        <div className="sticky top-0 flex items-center justify-between p-4 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
          <div>
            <h3
              id="order-detail-title"
              className="text-lg font-bold text-slate-900"
            >
              Order #{order._id.slice(-8)}
            </h3>
            <p className="text-sm text-slate-500">
              {formatDateTime(order.createdAt)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label="Close order details"
          >
            <XCircle size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Status Timeline */}
          <section aria-labelledby="status-heading">
            <div className="flex items-center justify-between mb-4">
              <h4 id="status-heading" className="font-semibold text-slate-900">
                Order Status
              </h4>
              <StatusBadge status={order.status} size="md" />
            </div>
            <OrderStepper
              currentStatus={order.status}
              role={role}
              showLabels={true}
            />
          </section>

          {/* Order Details Grid */}
          <section
            aria-labelledby="details-heading"
            className="grid gap-4 sm:grid-cols-2"
          >
            <div className="bg-slate-50 rounded-xl p-4">
              <h5 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <Package size={16} className="text-emerald-600" /> Product
              </h5>
              <p className="font-medium text-slate-900">
                {order.productId?.title}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                {order.productId?.enterprise} • {order.quantity} {order.unit}
              </p>
              <p className="font-bold text-emerald-700 mt-2">
                {formatCurrency(order.totalAmount)}
              </p>
            </div>
            <div className="bg-slate-50 rounded-xl p-4">
              <h5 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                {role === "farmer" ? (
                  <>
                    <MessageSquare size={16} className="text-emerald-600" />
                    Customer
                  </>
                ) : (
                  <>
                    <ShoppingBag size={16} className="text-emerald-600" />
                    Farmer
                  </>
                )}
              </h5>
              <p className="font-medium text-slate-900">
                {role === "farmer"
                  ? order.customerId?.fullName
                  : order.farmerId?.fullName}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                {role === "farmer"
                  ? `${order.customerId?.sector}, ${order.customerId?.district}`
                  : `${order.farmerId?.sector}, ${order.farmerId?.district}`}
              </p>
              {(role === "farmer"
                ? order.customerId?.phone
                : order.farmerId?.phone) && (
                <p className="text-sm text-slate-500 mt-1">
                  {role === "farmer"
                    ? order.customerId?.phone
                    : order.farmerId?.phone}
                </p>
              )}
            </div>
            <div className="bg-slate-50 rounded-xl p-4">
              <h5 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <Truck size={16} className="text-emerald-600" /> Delivery
              </h5>
              <p className="text-sm text-slate-600">
                {order.deliveryMethod === "pickup"
                  ? "Pickup at farm"
                  : order.deliveryMethod === "delivery"
                    ? "Delivery"
                    : "Meetup"}
              </p>
              {order.deliveryAddress?.sector && (
                <p className="text-sm text-slate-600 mt-1">
                  {order.deliveryAddress.sector}, {order.deliveryAddress.cell},{" "}
                  {order.deliveryAddress.village}
                </p>
              )}
              {order.collectionAt && (
                <p className="text-sm text-slate-600 mt-1">
                  Collection: {formatDateTime(order.collectionAt)}
                </p>
              )}
            </div>
            <div className="bg-slate-50 rounded-xl p-4">
              <h5 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <DollarSign size={16} className="text-emerald-600" /> Payment
              </h5>
              <p className="text-sm text-slate-600">
                {order.paymentMethod.replace("_", " ")}
              </p>
              <p className="text-sm text-slate-600 mt-1">
                Status: {order.paymentStatus}
              </p>
            </div>
          </section>

          {/* Status Actions (Farmer) */}
          {isActionable && (
            <section
              aria-labelledby="actions-heading"
              className="p-4 bg-emerald-50 rounded-xl border border-emerald-100"
            >
              <h5
                id="actions-heading"
                className="font-semibold text-emerald-900 mb-3 flex items-center gap-2"
              >
                <AlertCircle size={18} />
                Update Status
              </h5>
              <div className="flex flex-wrap gap-2">
                {nextStatuses.slice(0, 2).map((nextStatus) => (
                  <button
                    key={nextStatus}
                    onClick={() => onAction(order, nextStatus)}
                    disabled={isLoading}
                    className="px-4 py-2 rounded-lg border border-emerald-300 bg-white text-emerald-700 text-sm font-semibold hover:bg-emerald-50 transition disabled:opacity-50"
                  >
                    {STATUS_LABELS[nextStatus]}
                  </button>
                ))}
                <button
                  onClick={() => {
                    const reason = prompt("Rejection reason (required):")
                    if (reason?.trim())
                      onAction(order, "rejected", { reason: reason.trim() })
                  }}
                  disabled={isLoading}
                  className="px-4 py-2 rounded-lg border border-rose-300 bg-white text-rose-700 text-sm font-semibold hover:bg-rose-50 transition disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </section>
          )}

          {/* Customer Actions */}
          {role === "customer" &&
            (order.status === "approved" ||
              order.status === "confirmed" ||
              order.status === "processing" ||
              order.status === "ready") && (
              <section
                aria-labelledby="customer-actions-heading"
                className="p-4 bg-blue-50 rounded-xl border border-blue-100"
              >
                <h5
                  id="customer-actions-heading"
                  className="font-semibold text-blue-900 mb-3 flex items-center gap-2"
                >
                  <Truck size={18} />
                  Collection & Completion
                </h5>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => onAction(order, "propose_collection")}
                    disabled={isLoading}
                    className="px-4 py-2 rounded-lg border border-blue-300 bg-white text-blue-700 text-sm font-semibold hover:bg-blue-50 transition disabled:opacity-50"
                  >
                    Propose Collection Time
                  </button>
                  <button
                    onClick={() => onAction(order, "complete")}
                    disabled={isLoading}
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    Mark Completed
                  </button>
                </div>
              </section>
            )}

          {/* Messages */}
          <section
            aria-labelledby="messages-heading"
            className="border-t border-slate-200 pt-6"
          >
            <h5
              id="messages-heading"
              className="font-semibold text-slate-900 mb-4 flex items-center gap-2"
            >
              <MessageSquare size={18} className="text-emerald-600" />
              Conversation
            </h5>
            <OrderMessageThread
              order={order}
              role={role}
              onSendMessage={onSendMessage}
              isLoading={isLoading}
            />
          </section>

          {/* Events Timeline */}
          <section
            aria-labelledby="events-heading"
            className="border-t border-slate-200 pt-6"
          >
            <h5
              id="events-heading"
              className="font-semibold text-slate-900 mb-4"
            >
              Activity Log
            </h5>
            <div className="space-y-3">
              {order.events
                ?.slice()
                .reverse()
                .map((evt, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-sm">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Clock size={14} className="text-slate-500" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{evt.note}</p>
                      <p className="text-slate-500 text-xs">
                        {formatDateTime(evt.createdAt)} by{" "}
                        {evt.actorId?.fullName || "System"}
                      </p>
                    </div>
                  </div>
                ))}
              {(!order.events || order.events.length === 0) && (
                <p className="text-center text-slate-500 py-4 text-sm">
                  No activity recorded yet
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

interface OrderMessageThreadProps {
  order: Order
  role: "farmer" | "customer"
  onSendMessage: (orderId: string, text: string) => void
  isLoading?: boolean
}

function OrderMessageThread({
  order,
  role,
  onSendMessage,
  isLoading = false,
}: OrderMessageThreadProps) {
  const [newMessage, setNewMessage] = React.useState("")
  const currentUserId =
    role === "farmer" ? order.farmerId?._id : order.customerId?._id

  const handleSend = () => {
    if (!newMessage.trim()) return
    onSendMessage(order._id, newMessage.trim())
    setNewMessage("")
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
        {order.messages?.map((msg, idx) => {
          const isMine = msg.senderId === currentUserId
          return (
            <div
              key={idx}
              className={`flex ${isMine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[75%] p-3 rounded-2xl ${
                  isMine
                    ? "bg-emerald-100 text-emerald-900 rounded-tr-md"
                    : "bg-slate-100 text-slate-900 rounded-tl-md"
                }`}
              >
                <p className="text-sm">{msg.text}</p>
                <p className="text-xs opacity-60 mt-1 text-right">
                  {formatDateTime(msg.createdAt)}
                </p>
              </div>
            </div>
          )
        })}
        {(!order.messages || order.messages.length === 0) && (
          <p className="text-center text-slate-500 py-8 text-sm">
            No messages yet. Start the conversation!
          </p>
        )}
      </div>

      <div className="flex gap-2 pt-2 border-t border-slate-100">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="Type a message..."
          className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"
          disabled={isLoading}
          autoFocus
        />
        <button
          onClick={handleSend}
          disabled={!newMessage.trim() || isLoading}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50 transition min-h-[44px]"
        >
          Send
        </button>
      </div>
    </div>
  )
}
