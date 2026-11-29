// One API origin for every browser client. Set VITE_API_URL to override per deployment.
export const API_BASE_URL = (import.meta.env.VITE_API_URL || "https://ahub-1.onrender.com").replace(/\/$/, "")
