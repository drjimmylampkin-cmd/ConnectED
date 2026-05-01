// Auth constants — single source of truth for token config and cookie names

export const AUTH_COOKIE = 'cxd-session' as const;
export const REFRESH_COOKIE = 'cxd-refresh' as const;
export const SCHOOL_COOKIE = 'cxd-school' as const;

export const TOKEN_TTL_SECONDS = 60 * 60;              // 1 hour — access token
export const REFRESH_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days — refresh token
export const SESSION_TTL_SECONDS = REFRESH_TTL_SECONDS;

export const BCRYPT_ROUNDS = 12;

/** Minimum password requirements */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{12,}$/;

/**
 * Demo school UUID — used in dev/demo mode when a session has no real schoolId.
 * Never use this in production logic; always guard with isDev() first.
 */
export const DEMO_SCHOOL_ID = '00000000-0000-0000-0000-000000000099' as const;
