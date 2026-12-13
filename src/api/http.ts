export interface FieldError {
  field: string
  message: string
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fieldErrors: FieldError[] = [],
  ) {
    super(message)
  }
}

export type QueryValue = string | number | boolean | null | undefined
export type QueryParams = Record<string, QueryValue | QueryValue[]>

export interface RequestOptions {
  method?: string
  body?: unknown
  query?: QueryParams
  headers?: Record<string, string>
  responseType?: 'json' | 'text' | 'blob'
  retry?: boolean
  signal?: AbortSignal
}

/** Serializes query parameters, skipping null/undefined/empty values and repeating array keys. */
export function buildQuery(params?: QueryParams): string {
  if (!params) return ''
  const search = new URLSearchParams()
  for (const [key, raw] of Object.entries(params)) {
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (item !== undefined && item !== null && item !== '') {
          search.append(key, String(item))
        }
      }
    } else if (raw !== undefined && raw !== null && raw !== '') {
      search.set(key, String(raw))
    }
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

function isRawBody(body: unknown): body is BodyInit {
  return (
    body instanceof FormData ||
    body instanceof Blob ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body) ||
    typeof body === 'string'
  )
}

function parseFieldErrors(problem: Record<string, unknown>): FieldError[] {
  const raw = Array.isArray(problem.errors)
    ? problem.errors
    : Array.isArray(problem.fieldErrors)
      ? problem.fieldErrors
      : []
  return raw.filter(
    (item): item is FieldError =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as Record<string, unknown>).field === 'string' &&
      typeof (item as Record<string, unknown>).message === 'string',
  )
}

let refreshing: Promise<boolean> | null = null

async function refreshTokens(): Promise<boolean> {
  refreshing ??= fetch('/api/auth/sessions/current/tokens', { method: 'POST', credentials: 'same-origin' })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

/** Calls the API with the cookies of the session. An expired access token is refreshed once. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const url = options.query ? `${path}${buildQuery(options.query)}` : path
  const headers: Record<string, string> = { ...options.headers }
  let body: BodyInit | undefined

  if (options.body !== undefined) {
    if (isRawBody(options.body)) {
      body = options.body
    } else {
      headers['Content-Type'] ??= 'application/json'
      body = JSON.stringify(options.body)
    }
  }

  const response = await fetch(url, {
    method: options.method ?? 'GET',
    credentials: 'same-origin',
    headers: Object.keys(headers).length ? headers : undefined,
    body,
    signal: options.signal,
  })

  if (response.status === 401 && options.retry !== false && !path.startsWith('/api/auth/')) {
    if (await refreshTokens()) {
      return request(path, { ...options, retry: false })
    }
  }

  if (!response.ok) {
    let detail = response.statusText
    let fieldErrors: FieldError[] = []
    try {
      const problem = (await response.json()) as Record<string, unknown>
      if (typeof problem.detail === 'string') detail = problem.detail
      else if (typeof problem.title === 'string') detail = problem.title
      fieldErrors = parseFieldErrors(problem)
    } catch {
      // The body is not a problem detail.
    }
    throw new ApiError(response.status, detail, fieldErrors)
  }

  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    return undefined as T
  }
  if (options.responseType === 'blob') {
    return (await response.blob()) as T
  }
  if (options.responseType === 'text') {
    return (await response.text()) as T
  }
  return (await response.json()) as T
}

export { refreshTokens }
