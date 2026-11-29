import { z } from "zod"

export const ORDER_STATUSES = [
  "requested",
  "confirmed",
  "processing",
  "ready",
  "out_for_delivery",
  "completed",
  "cancelled",
  "rejected",
] as const

export const STATUS_FLOW = [
  "requested",
  "confirmed",
  "processing",
  "ready",
  "out_for_delivery",
  "completed",
] as const

export type OrderStatus = typeof ORDER_STATUSES[number]
export type FlowStatus = typeof STATUS_FLOW[number]

export const STATUS_LABELS: Record<OrderStatus, string> = {
  requested: "Requested",
  confirmed: "Confirmed",
  processing: "Processing",
  ready: "Ready",
  out_for_delivery: "Out for Delivery",
  completed: "Completed",
  cancelled: "Cancelled",
  rejected: "Rejected",
}

export const STATUS_COLORS: Record<OrderStatus, string> = {
  requested: "bg-blue-100 text-blue-800 border-blue-200",
  confirmed: "bg-indigo-100 text-indigo-800 border-indigo-200",
  processing: "bg-amber-100 text-amber-800 border-amber-200",
  ready: "bg-emerald-100 text-emerald-800 border-emerald-200",
  out_for_delivery: "bg-purple-100 text-purple-800 border-purple-200",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  cancelled: "bg-rose-100 text-rose-800 border-rose-200",
  rejected: "bg-rose-100 text-rose-800 border-rose-200",
}

export const STATUS_ICONS: Record<OrderStatus, string> = {
  requested: "Clock",
  confirmed: "CheckCircle2",
  processing: "Loader2",
  ready: "Package",
  out_for_delivery: "Truck",
  completed: "CheckCircle2",
  cancelled: "XCircle",
  rejected: "AlertCircle",
}

export const ORDER_SCHEMA = z.object({
  _id: z.string(),
  productId: z.object({
    _id: z.string(),
    title: z.string(),
    enterprise: z.string().optional(),
    price: z.number().optional(),
    unit: z.string().optional(),
    images: z.array(z.object({ url: z.string() })).optional(),
  }),
  customerId: z
    .object({
      _id: z.string(),
      fullName: z.string(),
      sector: z.string().optional(),
      district: z.string().optional(),
      phone: z.string().optional(),
    })
    .optional(),
  farmerId: z
    .object({
      _id: z.string(),
      fullName: z.string(),
      sector: z.string().optional(),
      district: z.string().optional(),
      phone: z.string().optional(),
    })
    .optional(),
  quantity: z.number(),
  unit: z.string(),
  unitPrice: z.number(),
  totalAmount: z.number(),
  currency: z.string().default("RWF"),
  deliveryMethod: z.enum(["pickup", "delivery", "meetup"]).default("pickup"),
  deliveryAddress: z
    .object({
      sector: z.string().optional(),
      cell: z.string().optional(),
      village: z.string().optional(),
      coordinates: z.object({ lat: z.number(), lng: z.number() }).optional(),
      instructions: z.string().optional(),
    })
    .optional(),
  paymentMethod: z
    .enum(["cash_on_delivery", "mobile_money", "bank_transfer", "card"])
    .default("cash_on_delivery"),
  paymentStatus: z
    .enum(["pending", "partial", "paid", "refunded", "failed"])
    .default("pending"),
  status: z.enum(ORDER_STATUSES),
  rejectionReason: z.string().optional(),
  cancellationReason: z.string().optional(),
  agreedAt: z.string().optional(),
  collectionAt: z.string().optional(),
  deliveredAt: z.string().optional(),
  completedAt: z.string().optional(),
  createdAt: z.string(),
  messages: z
    .array(
      z.object({
        _id: z.string().optional(),
        senderId: z.string(),
        text: z.string(),
        image: z.string().optional(),
        createdAt: z.string(),
      }),
    )
    .optional(),
  events: z
    .array(
      z.object({
        _id: z.string().optional(),
        status: z.string(),
        note: z.string(),
        actorId: z.object({ fullName: z.string() }).optional(),
        createdAt: z.string(),
      }),
    )
    .optional(),
})

export type Order = z.infer<typeof ORDER_SCHEMA>

export const SUMMARY_SCHEMA = z.object({
  activeOrders: z.number(),
  awaitingAction: z.number(),
  readyForPickup: z.number(),
  completedValue: z.number(),
  completedCount: z.number(),
})

export type OrderSummary = z.infer<typeof SUMMARY_SCHEMA>

export const MESSAGE_SCHEMA = z.object({
  text: z.string().min(1, "Message cannot be empty").max(2000),
})

export type MessageInput = z.infer<typeof MESSAGE_SCHEMA>

export const STATUS_UPDATE_SCHEMA = z.object({
  status: z.enum(ORDER_STATUSES),
  reason: z.string().optional(),
})

export type StatusUpdateInput = z.infer<typeof STATUS_UPDATE_SCHEMA>

export const COLLECTION_SCHEMA = z.object({
  collectionAt: z.string().datetime(),
})

export type CollectionInput = z.infer<typeof COLLECTION_SCHEMA>

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    minimumFractionDigits: 0,
  }).format(amount)
}

export function formatDateTime(
  dateString: string | Date | null | undefined,
): string {
  if (!dateString) return "—"
  return new Date(dateString).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function formatDate(
  dateString: string | Date | null | undefined,
): string {
  if (!dateString) return "—"
  return new Date(dateString).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export function getFlowIndex(status: OrderStatus): number {
  return STATUS_FLOW.indexOf(status as FlowStatus)
}

export function getNextStatuses(
  currentStatus: OrderStatus,
  maxSteps = 2,
): FlowStatus[] {
  const idx = getFlowIndex(currentStatus)
  if (idx === -1 || idx >= STATUS_FLOW.length - 1) return []
  return STATUS_FLOW.slice(idx + 1, idx + 1 + maxSteps) as FlowStatus[]
}

export function isActionableStatus(
  status: OrderStatus,
  role: "farmer" | "customer",
): boolean {
  if (role === "farmer") {
    return (
      STATUS_FLOW.includes(status as FlowStatus) &&
      getFlowIndex(status) < STATUS_FLOW.length - 1
    )
  }
  return (
    status === "confirmed" ||
    status === "processing" ||
    status === "ready"
  )
}

export type OrderActionStatus = OrderStatus | "propose_collection"

export function getRoleActions(
  status: OrderStatus,
  role: "farmer" | "customer",
): Array<{
  label: string
  status: OrderActionStatus
  variant: "primary" | "secondary" | "destructive"
  reason?: boolean
}> {
  const actions: Array<{
    label: string
    status: OrderActionStatus
    variant: "primary" | "secondary" | "destructive"
    reason?: boolean
  }> = []

  if (role === "farmer") {
    const nextStatuses = getNextStatuses(status)
    nextStatuses.forEach((s) => {
      actions.push({
        label: STATUS_LABELS[s],
        status: s,
        variant: s === "completed" ? "primary" : "secondary",
      })
    })
    if (status !== "rejected" && status !== "cancelled") {
      actions.push({
        label: "Reject",
        status: "rejected",
        variant: "destructive",
        reason: true,
      })
    }
  } else {
    if (
      status === "confirmed" ||
      status === "processing" ||
      status === "ready"
    ) {
      actions.push({
        label: "Propose Collection",
        status: "propose_collection",
        variant: "secondary",
      })
      actions.push({
        label: "Mark Completed",
        status: "completed",
        variant: "primary",
      })
    }
  }

  return actions
}
