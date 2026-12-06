const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1'
export const ACCESS_TOKEN_KEY = 'inframind_access_token'
export const AUTH_SESSION_KEY = 'inframind_prototype_session_v1'

function expireSession(): void {
  window.localStorage.removeItem(ACCESS_TOKEN_KEY)
  window.localStorage.removeItem(AUTH_SESSION_KEY)
  window.dispatchEvent(new Event('inframind:session-expired'))
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = window.localStorage.getItem(ACCESS_TOKEN_KEY)
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: string } | null
    if (response.status === 401 && token) expireSession()
    throw new Error(body?.detail ?? `API request failed (${response.status})`)
  }
  return response.json() as Promise<T>
}

export function apiToken(): string | null {
  return window.localStorage.getItem(ACCESS_TOKEN_KEY)
}
