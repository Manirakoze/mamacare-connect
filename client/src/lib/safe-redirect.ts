export function safeRedirectPath(value: unknown, fallback: string): string {
  const candidate =
    typeof value === 'string'
      ? value
      : typeof value === 'object' &&
          value !== null &&
          'pathname' in value &&
          typeof value.pathname === 'string'
        ? value.pathname
        : undefined

  if (
    !candidate ||
    !candidate.startsWith('/') ||
    candidate.startsWith('//') ||
    candidate.includes('\\') ||
    candidate.includes('://')
  ) {
    return fallback
  }

  return candidate
}

export function safeInternalRoute(value: unknown): string | null {
  const candidate = safeRedirectPath(value, '')
  return candidate || null
}
