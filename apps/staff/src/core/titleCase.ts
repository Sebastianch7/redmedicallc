/** Igual a `titleCase()` de index.html:1772. */
export function titleCase(s: string | null | undefined): string {
  return (s || '')
    .toString()
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ')
}
