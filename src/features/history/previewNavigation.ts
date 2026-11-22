/**
 * Where the preview can go from version `index` of `count`. Versions are listed newest first, so
 * the next older one has a higher index. `position` counts from the oldest, so the newest version
 * reads as `count of count`.
 */
export function previewNav(index: number, count: number) {
  return {
    hasOlder: index < count - 1,
    hasNewer: index > 0,
    older: index + 1,
    newer: index - 1,
    position: count - index,
  };
}
