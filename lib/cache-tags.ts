import { updateTag } from "next/cache";

export const CACHE_TAGS = {
  generators: "generators",
  customers: "customers",
  rentals: "rentals",
  monitoring: "monitoring",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/**
 * Immediately expires Next.js server cache tags from within a Server Action
 * so subsequent reads reflect the caller's write without stale data.
 */
export function invalidateTags(...tags: CacheTag[]) {
  for (const tag of new Set(tags)) {
    updateTag(tag);
  }
}
