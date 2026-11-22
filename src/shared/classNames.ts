/** Joins the class names that are set, skipping false, null and undefined. */
export const classNames = (...parts: (string | false | null | undefined)[]): string =>
  parts.filter(Boolean).join(" ");
