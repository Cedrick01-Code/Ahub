import React, { useState, useEffect, useMemo } from "react"
import { operationsApi } from "../lib/operationsApi"
import { FullPageLayout } from "../components/FullPageLayout"
import {
  Search,
  Filter,
  Grid,
  List,
  Plus,
  Edit,
  Trash2,
  Eye,
  Heart,
  ShoppingCart,
  Star,
  Truck,
  MapPin,
  Tag,
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  Image,
  DollarSign,
  Package,
  MoreVertical,
  CheckCircle2,
  Circle,
  MessageSquare,
  ExternalLink,
} from "lucide-react"

const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"
const card =
  "portal-panel rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:border-emerald-200 hover:shadow-md sm:p-6"

const CATEGORIES = [
  "crops",
  "vegetables",
  "fruits",
  "eggs",
  "milk",
  "poultry",
  "livestock",
  "other",
]
const UNITS = ["kg", "piece", "crate", "litre", "dozen", "bag", "tonne", "head"]
const PRICE_UNITS = [
  "kg",
  "piece",
  "crate",
  "litre",
  "dozen",
  "bag",
  "tonne",
  "head",
]

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    minimumFractionDigits: 0,
  }).format(amount)
}

function formatNumber(num: number) {
  return new Intl.NumberFormat().format(num)
}

export function FarmerMarketPage() {
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    enterprise: "",
    category: "crops",
    subcategory: "",
    quantity: 1,
    unit: "kg",
    price: 0,
    priceUnit: "kg",
    availableAt: "",
    attributes: JSON.stringify({ organic: false, certified: false }),
  })
  const [images, setImages] = useState<File[]>([])

  const fetchProducts = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "12",
        ...(search && { q: search }),
        ...(categoryFilter && { category: categoryFilter }),
        ...(statusFilter && { status: statusFilter }),
      })
      const result = await operationsApi<{ data: { items: any[]; total: number; pages: number } }>(`/products?${params}`)
      setProducts(result.data?.items || [])
      setTotalPages(result.data?.pages || 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load products")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [page, search, categoryFilter, statusFilter])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (
      !formData.title.trim() ||
      !formData.category ||
      Number(formData.quantity) <= 0 ||
      Number(formData.price) < 0
    )
      return
    try {
      const form = new FormData()
      Object.entries(formData).forEach(([k, v]) => form.append(k, String(v)))
      images.forEach((img) => form.append("images", img))

      if (editingId) {
        await operationsApi(`/products/${editingId}`, "PATCH", form, true)
      } else {
        await operationsApi("/products", "POST", form, true)
      }
      setShowCreate(false)
      setEditingId(null)
      setFormData({
        title: "",
        description: "",
        enterprise: "",
        category: "crops",
        subcategory: "",
        quantity: 1,
        unit: "kg",
        price: 0,
        priceUnit: "kg",
        availableAt: "",
        attributes: JSON.stringify({ organic: false, certified: false }),
      })
      setImages([])
      fetchProducts()
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to save product")
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this product?")) return
    try {
      await operationsApi(`/products/${id}`, "DELETE")
      fetchProducts()
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to delete")
    }
  }

  const handleEdit = (product: any) => {
    setEditingId(product._id)
    setFormData({
      title: product.title,
      description: product.description || "",
      enterprise: product.enterprise || "",
      category: product.category || "crops",
      subcategory: product.subcategory || "",
      quantity: product.quantity,
      unit: product.unit || "kg",
      price: product.price,
      priceUnit: product.priceUnit || product.unit || "kg",
      availableAt: product.availableAt
        ? new Date(product.availableAt).toISOString().slice(0, 16)
        : "",
      attributes: JSON.stringify(
        product.attributes || { organic: false, certified: false },
      ),
    })
    setImages([])
    setShowCreate(true)
  }

  return (
    <FullPageLayout
      title="Market - My Products"
      subtitle="Manage your agricultural product listings"
      activeHref="/farmer/market"
    >
      <div className="space-y-6">
        {/* Header Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setEditingId(null)
                setShowCreate(true)
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 transition shadow-xs"
            >
              <Plus size={16} /> Add Product
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 bg-white border border-slate-200 rounded-2xl p-3 sm:p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="search"
              placeholder="Search products..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className={input + " pl-10"}
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value)
              setPage(1)
            }}
            className={input + " w-full sm:w-auto min-w-0 sm:min-w-[150px]"}
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.charAt(0).toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
            className={input + " w-full sm:w-auto min-w-0 sm:min-w-[140px]"}
          >
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="paused">Paused</option>
            <option value="soldout">Sold Out</option>
            <option value="draft">Draft</option>
          </select>
          <div className="flex items-center gap-1 border-l border-slate-200 pl-3">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-2 rounded-lg ${
                viewMode === "grid"
                  ? "bg-emerald-100 text-emerald-700"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <Grid size={18} />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-2 rounded-lg ${
                viewMode === "list"
                  ? "bg-emerald-100 text-emerald-700"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              <List size={18} />
            </button>
          </div>
        </div>

        {/* Product List */}
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="animate-pulse rounded-xl border border-slate-200 p-5 h-64"
              >
                <div className="h-40 bg-slate-200 rounded mb-3" />
                <div className="h-5 bg-slate-200 rounded w-3/4 mb-2" />
                <div className="h-4 bg-slate-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12">
            <Package className="mx-auto h-14 w-14 text-slate-300" />
            <p className="mt-3 text-slate-500">No products found</p>
            <p className="mt-1 text-sm text-slate-400">
              Add your first product to start selling
            </p>
          </div>
        ) : (
          <>
            {viewMode === "grid" ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {products.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {products.map((product) => (
                  <ProductListCard
                    key={product._id}
                    product={product}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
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
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="px-4 text-sm font-medium">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages || loading}
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </>
        )}

        {/* Create/Edit Modal */}
        {(showCreate || editingId) && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => {
              setShowCreate(false)
              setEditingId(null)
              setImages([])
            }}
          >
            <div
              className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-white rounded-2xl p-4 sm:p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold">
                  {editingId ? "Edit Product" : "Add New Product"}
                </h3>
                <button
                  onClick={() => {
                    setShowCreate(false)
                    setEditingId(null)
                    setImages([])
                  }}
                  className="p-1 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Title
                    <input
                      required
                      value={formData.title}
                      onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                      }
                      className={input}
                      placeholder="e.g., Fresh Organic Tomatoes"
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Category
                    <select
                      value={formData.category}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          category: e.target.value,
                          priceUnit: e.target.value,
                        })
                      }
                      className={input}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c.charAt(0).toUpperCase() + c.slice(1)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Subcategory
                    <input
                      value={formData.subcategory}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          subcategory: e.target.value,
                        })
                      }
                      className={input}
                      placeholder="e.g., Cherry Tomatoes"
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Enterprise
                    <input
                      value={formData.enterprise}
                      onChange={(e) =>
                        setFormData({ ...formData, enterprise: e.target.value })
                      }
                      className={input}
                      placeholder="e.g., Tomato"
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Quantity
                    <input
                      type="number"
                      min="1"
                      value={formData.quantity}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          quantity: Number(e.target.value),
                        })
                      }
                      className={input}
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Unit
                    <select
                      value={formData.unit}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          unit: e.target.value,
                          priceUnit: e.target.value,
                        })
                      }
                      className={input}
                    >
                      {UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Price
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={formData.price}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          price: Number(e.target.value),
                        })
                      }
                      className={input}
                      placeholder="0"
                    />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Price Unit
                    <select
                      value={formData.priceUnit}
                      onChange={(e) =>
                        setFormData({ ...formData, priceUnit: e.target.value })
                      }
                      className={input}
                    >
                      {PRICE_UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-slate-700">
                    Available From
                    <input
                      type="datetime-local"
                      value={formData.availableAt}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          availableAt: e.target.value,
                        })
                      }
                      className={input}
                    />
                  </label>
                </div>
                <label className="block text-sm font-medium text-slate-700">
                  Description
                  <textarea
                    rows={3}
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className={input}
                    placeholder="Describe your product..."
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Attributes (JSON)
                  <textarea
                    rows={2}
                    value={formData.attributes}
                    onChange={(e) =>
                      setFormData({ ...formData, attributes: e.target.value })
                    }
                    className={input + " font-mono text-xs"}
                    placeholder='{"organic": true, "certified": false}'
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Images
                  <div className="flex flex-wrap gap-2 mt-2">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) =>
                        setImages(Array.from(e.target.files || []))
                      }
                      className="text-sm"
                    />
                    {images.map((img, i) => (
                      <div
                        key={i}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 rounded text-xs"
                      >
                        {img.name}
                        <button
                          type="button"
                          onClick={() =>
                            setImages(images.filter((_, j) => j !== i))
                          }
                          className="text-red-500 ml-1"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </label>
                <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreate(false)
                      setEditingId(null)
                      setImages([])
                    }}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 transition"
                  >
                    {editingId ? "Update" : "Create"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </FullPageLayout>
  )
}

function ProductCard({
  product,
  onEdit,
  onDelete,
}: {
  product: any
  onEdit: (p: any) => void
  onDelete: (id: string) => void
}) {
  const primaryImg = product.primaryImage?.url || product.images?.[0]?.url
  const statusColor =
    product.status === "available"
      ? "bg-emerald-100 text-emerald-800"
      : product.status === "soldout"
        ? "bg-rose-100 text-rose-800"
        : product.status === "paused"
          ? "bg-amber-100 text-amber-800"
          : "bg-slate-100 text-slate-700"

  return (
    <div className={card + " flex flex-col"}>
      <div className="relative aspect-square overflow-hidden rounded-xl mb-3 bg-slate-100">
        {primaryImg ? (
          <img
            src={primaryImg}
            alt={product.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-12 h-12 text-slate-300" />
          </div>
        )}
        <div className="absolute top-2 right-2 flex gap-1">
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-bold ${statusColor}`}
          >
            {product.status}
          </span>
        </div>
        {product.featured && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
            ★ Featured
          </span>
        )}
      </div>
      <h4 className="font-bold text-slate-900 truncate mb-1">
        {product.title}
      </h4>
      <p className="text-sm text-slate-500 truncate mb-2">
        {product.description || product.subcategory || product.category}
      </p>
      <div className="flex items-center justify-between mb-3">
        <span className="font-bold text-lg text-emerald-700">
          {formatCurrency(product.price)} / {product.priceUnit}
        </span>
        <span className="text-xs text-slate-500">
          Qty: {formatNumber(product.quantity)} {product.unit}
        </span>
      </div>
      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
        <button
          onClick={() => onEdit(product)}
          className="flex-1 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
        >
          Edit
        </button>
        <button
          onClick={() => onDelete(product._id)}
          className="px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-lg transition"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  )
}

function ProductListCard({
  product,
  onEdit,
  onDelete,
}: {
  product: any
  onEdit: (p: any) => void
  onDelete: (id: string) => void
}) {
  const primaryImg = product.primaryImage?.url || product.images?.[0]?.url
  const statusColor =
    product.status === "available"
      ? "bg-emerald-100 text-emerald-800"
      : product.status === "soldout"
        ? "bg-rose-100 text-rose-800"
        : product.status === "paused"
          ? "bg-amber-100 text-amber-800"
          : "bg-slate-100 text-slate-700"

  return (
    <div className={card + " flex items-center gap-4"}>
      <div className="w-20 h-20 flex-shrink-0 overflow-hidden rounded-xl bg-slate-100">
        {primaryImg ? (
          <img
            src={primaryImg}
            alt={product.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-8 h-8 text-slate-300" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h4 className="font-bold text-slate-900 truncate">{product.title}</h4>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-bold ${statusColor}`}
          >
            {product.status}
          </span>
        </div>
        <p className="text-sm text-slate-500 truncate">
          {product.description || product.subcategory || product.category}
        </p>
        <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
          <span>{product.category}</span>
          <span>
            {formatNumber(product.quantity)} {product.unit}
          </span>
          <span>{product.enterprise}</span>
        </div>
      </div>
      <div className="flex flex-col items-end gap-2">
        <span className="font-bold text-lg text-emerald-700">
          {formatCurrency(product.price)} / {product.priceUnit}
        </span>
        <div className="flex gap-1">
          <button
            onClick={() => onEdit(product)}
            className="p-2 text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
            title="Edit"
          >
            <Edit size={16} />
          </button>
          <button
            onClick={() => onDelete(product._id)}
            className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition"
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
