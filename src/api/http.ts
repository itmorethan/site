export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

interface RequestOptions {
  method?: string
  body?: unknown
  retry?: boolean
  signal?: AbortSignal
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
  const response = await fetch(path, {
    method: options.method ?? 'GET',
    credentials: 'same-origin',
    headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  })

  if (response.status === 401 && options.retry !== false && !path.startsWith('/api/auth/')) {
    if (await refreshTokens()) {
      return request(path, { ...options, retry: false })
    }
  }

  if (!response.ok) {
    let detail = response.statusText
    try {
      const problem = await response.json()
      detail = problem.detail ?? problem.title ?? detail
    } catch {
      // The body is not a problem detail.
    }
    throw new ApiError(response.status, detail)
  }

  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    return undefined as T
  }
  return (await response.json()) as T
}

export { refreshTokens }
