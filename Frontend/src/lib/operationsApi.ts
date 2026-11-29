import { API_BASE_URL } from "./apiBase"

export async function operationsApi<T>(
  path: string,
  method = "GET",
  body?: Record<string, unknown> | FormData,
  _isMultipart = false,
): Promise<T> {
  const token = localStorage.getItem("ahub_token")
  const isFormData = body instanceof FormData
  const response = await fetch(`${API_BASE_URL}/api/operations${path}`, {
    method,
    headers: {
      ...(!isFormData && body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: isFormData ? body : JSON.stringify(body) } : {}),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok)
    throw new Error(result.message || "Request could not be completed.")
  return result as T
}
