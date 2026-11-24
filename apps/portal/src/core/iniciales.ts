/** Igual a `iniciales` de portal.html:2077-2078. */
export const iniciales = (n: string | null | undefined): string =>
  String(n || '')
    .replace(/^(Dr|Dra)\.?\s*/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase() || 'MD'
