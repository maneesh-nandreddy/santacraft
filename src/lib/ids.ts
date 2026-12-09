/** Escape a value for use inside a PostgREST ilike/or filter. */
export const escapeLike = (s: string) => s.replace(/[%_,()\\]/g, " ").trim();
