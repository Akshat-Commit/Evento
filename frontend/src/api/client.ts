/** An error from the API, carrying the server's message (or a friendly one) and the HTTP status. */
export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const NETWORK_ERROR_MESSAGE = 'Cannot reach the server. Check your connection and try again.'

let unauthorizedHandler: (() => void) | null = null

/**
 * Registers what to do when the server rejects the token we sent (e.g. it expired).
 * Returns a function that removes the handler again.
 */
export function onUnauthorized(handler: () => void): () => void {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  token?: string
}

/**
 * Calls the Evento API at /api<path> and returns the JSON reply.
 * Any failure becomes an ApiError whose message is safe to show to the user.
 */
export async function apiRequest<T>(path: string, { method = 'GET', body, token }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0)
  }

  // 204 No Content (e.g. a delete) has no body to read.
  const data: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined)
  // A 401 without a token is just bad credentials (login); with a token it means the session is over.
  if (response.status === 401 && token) unauthorizedHandler?.()
  if (!response.ok) {
    throw new ApiError(errorMessageFrom(data) ?? `Request failed (${response.status})`, response.status)
  }
  return data as T
}

/** Our API reports errors as { error: "<message>" }. */
function errorMessageFrom(data: unknown): string | undefined {
  const message = (data as { error?: unknown } | undefined)?.error
  return typeof message === 'string' ? message : undefined
}
