import { env } from '../../lib/env.js'

export const AUTH_COOKIE_NAME = env.AUTH_COOKIE_NAME
export const ACCESS_TOKEN_COOKIE = AUTH_COOKIE_NAME
export const REFRESH_TOKEN_COOKIE = `${AUTH_COOKIE_NAME}_refresh`
export const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000
export const AUTH_RATE_LIMIT_MAX_ATTEMPTS = 10
