import { getCustomSession } from "@/lib/custom-auth";

export interface SessionUserLike {
  uid?: string | null;
}

/**
 * Single source of truth for checking whether the active query runs in
 * local-first guest mode instead of hitting MongoDB API routes.
 */
export function isGuestMode(user?: SessionUserLike | null): boolean {
  if (user?.uid && user.uid !== "guest-user") return false;
  if (typeof window === "undefined") return false;
  return localStorage.getItem("invictus_guest_mode") === "true";
}

/**
 * Resolves the active user ID from AuthProvider state, custom session storage,
 * or an explicit fallback identifier.
 */
export function getActiveUserId(
  user?: SessionUserLike | null,
  fallbackId: string = "guest-user"
): string {
  if (user?.uid) return user.uid;
  if (typeof window !== "undefined") {
    const session = getCustomSession();
    if (session?.uid) return session.uid;
  }
  return fallbackId;
}
