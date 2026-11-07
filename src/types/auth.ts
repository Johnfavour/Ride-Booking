export type Role = 'rider' | 'driver';

/** What the app knows about whoever is signed in. Never includes password data. */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

/** What is kept in the browser for each account. */
export interface StoredUser extends SessionUser {
  phone: string;
  /** Random per-account salt (base64) */
  salt: string;
  /** PBKDF2 hash of the password (base64). The password itself is never stored. */
  hash: string;
  createdAt: string;
}