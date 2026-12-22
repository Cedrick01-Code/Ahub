// One API origin for every browser client. Firebase Hosting uses the Cloudflare Worker in production. Set VITE_API_URL to override per deployment.
export const API_BASE_URL = (import.meta.env.VITE_API_URL || "https://ahub-api.ahub-api.workers.dev").replace(/\/$/, "")
