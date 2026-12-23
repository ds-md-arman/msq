export interface Orderable {
  pinned: boolean
  createdAt?: { toMillis(): number }
}

/** Pinned notices first, then newest first. Does not change the input array. */
export function sortNotices<T extends Orderable>(notices: T[]): T[] {
  return [...notices].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
  })
}
