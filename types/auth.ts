// Shared auth & session types — used by middleware, server actions, and client components

export type RoleName =
  | 'super_admin'
  | 'school_admin'
  | 'teacher'
  | 'student'
  | 'parent'
  | 'counselor'
  | 'guest';

export type PermissionScope = 'own' | 'school' | 'global';

export interface Permission {
  resource: string;
  action: string;
  scope: PermissionScope;
}

// The decoded JWT payload stored in cookies / returned from verifyToken
export interface SessionPayload {
  sub: string;          // user UUID
  userId: string;       // backwards-compatible alias for sub
  jti: string;          // token UUID — matches hashed value in user_sessions
  email: string;
  firstName: string;
  lastName: string;
  roles: RoleName[];
  permissions: Permission[];
  schoolId: string | null;   // active tenant context
  iat: number;
  exp: number;
}

// Lightweight session kept in React context / cookies
export interface ActiveSession {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  roles: RoleName[];
  schoolId: string | null;
}

// What Next.js middleware attaches to request headers
export interface RequestContext {
  session: SessionPayload;
  schoolId: string | null;
}

// Result type for auth operations
export type AuthResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: number };
