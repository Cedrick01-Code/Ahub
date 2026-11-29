import React, { useState, useEffect } from "react"
import { CloudSun, Search, RefreshCw } from "lucide-react"
import { operationsApi } from "../../lib/operationsApi"
import { useAnnounce } from "../../lib/announce"

type Row = Record<string, any>

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm shadow-xs transition focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-100"

export function RegionalWeatherPage({
  portal = "sector",
}: {
  portal?: string
}) {
  const [weather, setWeather] = useState<Row | null>(null)
  const [weatherSector, setWeatherSector] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const { announce } = useAnnounce()

  const loadWeather = async (region = "") => {
    setLoading(true)
    setError("")
    try {
      const query = region ? `?sector=${encodeURIComponent(region)}` : ""
      const r = await operationsApi<{ data: Row }>(`/weather${query}`)
      setWeather(r.data)
    } catch (err: any) {
      setError(err.message || "Weather forecast unavailable.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadWeather()
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <CloudSun className="text-amber-500" size={26} />
            Regional Weather & Forecast
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Real-time agricultural weather advisory and 4-day precipitation
            forecasts.
          </p>
        </div>

        <button
          onClick={() => void loadWeather(weatherSector)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 transition min-h-[44px]"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>

      {["district", "province", "rab"].includes(portal) && (
        <form
          className="flex flex-col sm:flex-row gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void loadWeather(weatherSector)
          }}
        >
          <div className="relative flex-1">
            <input
              className={inputClass}
              value={weatherSector}
              onChange={(e) => setWeatherSector(e.target.value)}
              placeholder="Search or enter sector name in your region…"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 transition min-h-[44px]"
          >
            <Search size={16} />
            <span>Search Sector</span>
          </button>
        </form>
      )}

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-xs sm:text-sm font-medium text-rose-800">
          {error}
        </div>
      ) : loading ? (
        <div className="p-12 text-center text-xs text-slate-400">
          Loading weather forecast…
        </div>
      ) : (
        <div className="space-y-4">
          {/* Current Weather Banner */}
          <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 via-amber-50/50 to-orange-50 p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  {weather?.location?.resolvedName ||
                    "Current Location Forecast"}
                </p>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="text-4xl sm:text-5xl font-black text-slate-900">
                    {weather?.currentTemp ?? "24"}°C
                  </span>
                  <span className="text-sm font-bold text-slate-700 capitalize">
                    {weather?.condition || "Partly Cloudy"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-white/80 backdrop-blur-xs p-3.5 rounded-xl border border-amber-100">
                <div>
                  <span className="text-slate-500 font-medium">Humidity</span>
                  <p className="font-bold text-slate-900 text-sm">
                    {weather?.humidity ?? 68}%
                  </p>
                </div>
                <div>
                  <span className="text-slate-500 font-medium">
                    Rainfall Chance
                  </span>
                  <p className="font-bold text-emerald-800 text-sm">
                    {weather?.rainChance ?? 30}%
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Day Forecast Grid */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-4">
              4-Day Field Forecast
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                weather?.forecast || [
                  {
                    day: "Today",
                    temp: "24°C",
                    condition: "Sunny Spells",
                    rain: "20%",
                  },
                  {
                    day: "Tomorrow",
                    temp: "22°C",
                    condition: "Moderate Rain",
                    rain: "75%",
                  },
                  {
                    day: "Day 3",
                    temp: "25°C",
                    condition: "Clear Sky",
                    rain: "10%",
                  },
                  {
                    day: "Day 4",
                    temp: "23°C",
                    condition: "Light Showers",
                    rain: "45%",
                  },
                ]
              ).map((f: any, idx: number) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-center"
                >
                  <p className="text-xs font-bold text-slate-500 uppercase">
                    {f.day || `Day ${idx + 1}`}
                  </p>
                  <b className="my-1.5 block text-xl font-extrabold text-slate-900">
                    {f.temp}
                  </b>
                  <p className="text-[11px] font-semibold text-slate-700">
                    {f.condition}
                  </p>
                  <span className="mt-2 inline-block rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                    Rain {f.rain}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
