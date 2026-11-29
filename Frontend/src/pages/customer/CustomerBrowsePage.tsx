import React, { useState, useEffect, FormEvent } from "react"
import { Search, Heart, MapPin, ShoppingBag } from "lucide-react"
import { operationsApi } from "../../lib/operationsApi"
import { useAnnounce } from "../../lib/announce"
import { TranslateText } from "../../components/TranslateText"

type Row = Record<string, any>

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm shadow-xs transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"

export function CustomerBrowsePage() {
  const [products, setProducts] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState("")
  const [sector, setSector] = useState("")
  const [district, setDistrict] = useState("")
  const [enterprise, setEnterprise] = useState("")
  const [quantity, setQuantity] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState("")
  const { announce } = useAnnounce()

  const loadProducts = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (query) params.set("q", query)
      if (sector) params.set("sector", sector)
      if (district) params.set("district", district)
      if (enterprise) params.set("enterprise", enterprise)

      const r = await operationsApi<{ data: { items: Row[] } }>(
        `/products?${params.toString()}`,
      )
      setProducts(r.data?.items || [])
    } catch (e: any) {
      announce(e.message || "Could not load products.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadProducts()
  }, [])

  const handleSearch = (e: FormEvent) => {
    e.preventDefault()
    void loadProducts()
  }

  const toggleFavorite = async (p: Row) => {
    try {
      await operationsApi(
        `/favorites/${p._id}`,
        p.isFavorite ? "DELETE" : "PUT",
      )
      setProducts((current) =>
        current.map((row) =>
          row._id === p._id ? { ...row, isFavorite: !p.isFavorite } : row,
        ),
      )
    } catch (error: any) {
      announce(error.message || "Could not save product.")
    }
  }

  const handleOrderRequest = async (p: Row, e: FormEvent) => {
    e.preventDefault()
    const qty = Number(quantity[p._id])
    if (!qty || qty <= 0) return

    setBusy(p._id)
    try {
      await operationsApi("/orders", "POST", {
        productId: p._id,
        quantity: qty,
      })
      announce("Request sent! The farmer will notify you when it is reviewed.")
      setQuantity((prev) => ({ ...prev, [p._id]: "" }))
    } catch (error: any) {
      announce(error.message || "Order request failed.")
    } finally {
      setBusy("")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <ShoppingBag className="text-emerald-600" size={26} />
            Browse Farm Produce
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Buy fresh crops and livestock products directly from local farmers
            in Rwanda.
          </p>
        </div>
      </div>

      {/* Search Filter Form */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <form
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={handleSearch}
        >
          <input
            className={inputClass}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Product name (e.g. Maize, Milk)"
          />
          <input
            className={inputClass}
            value={enterprise}
            onChange={(e) => setEnterprise(e.target.value)}
            placeholder="Crop / livestock category"
          />
          <input
            className={inputClass}
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            placeholder="Sector"
          />
          <input
            className={inputClass}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            placeholder="District"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C6F52D] hover:bg-[#b8e624] px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#07170F] transition shadow-xs sm:col-span-2 lg:col-span-4 min-h-[44px]"
          >
            <Search size={16} />
            <span>Search Local Produce</span>
          </button>
        </form>
      </div>

      {/* Product List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center justify-between">
          <span>Available Listings ({products.length})</span>
          <span className="size-2 rounded-full bg-emerald-500" />
        </h2>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading produce listings…
          </div>
        ) : products.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No produce listings found.
          </div>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <article
                key={p._id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 hover:border-emerald-200 hover:bg-white transition flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {p.imageUrl && (
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      )}
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug">
                          {p.title}
                        </h3>
                        <p className="text-xs text-emerald-800 font-semibold mt-0.5">
                          {p.quantity} {p.unit || "units"} available
                        </p>
                        {p.description && (
                          <div className="mt-2 text-sm text-slate-600">
                            <p>{p.description}</p>
                            <TranslateText text={p.description} className="mt-1" />
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={
                        p.isFavorite ? "Remove saved listing" : "Save listing"
                      }
                      onClick={() => void toggleFavorite(p)}
                      className="text-rose-500 p-1 hover:text-rose-600 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
                    >
                      <Heart
                        size={20}
                        fill={p.isFavorite ? "currentColor" : "none"}
                      />
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-slate-500 flex items-center gap-1">
                    <MapPin size={14} className="text-slate-400 shrink-0" />
                    <span>
                      {p.farmerId?.fullName || "Farmer"} ·{" "}
                      {[p.farmerId?.sector, p.farmerId?.district]
                        .filter(Boolean)
                        .join(", ") || "Rwanda"}
                    </span>
                  </p>
                </div>

                <form
                  className="flex gap-2 pt-2 border-t border-slate-200/60"
                  onSubmit={(e) => void handleOrderRequest(p, e)}
                >
                  <input
                    required
                    min="0.01"
                    max={p.quantity}
                    step="any"
                    type="number"
                    value={quantity[p._id] || ""}
                    onChange={(e) =>
                      setQuantity((v) => ({ ...v, [p._id]: e.target.value }))
                    }
                    className={inputClass}
                    placeholder={`Quantity (${p.unit || "units"})`}
                  />
                  <button
                    type="submit"
                    disabled={busy === p._id}
                    className="shrink-0 rounded-xl bg-[#C6F52D] hover:bg-[#b8e624] px-4 text-xs font-extrabold text-[#07170F] disabled:opacity-50 transition min-h-[44px]"
                  >
                    {busy === p._id ? "Sending…" : "Request"}
                  </button>
                </form>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
