/** Galeria — oculta sufixo dev «(fixture)» em rótulos mock. */
export function formatDesignFixtureLabel(
  text: string | null | undefined,
  designPreview: boolean,
): string {
  if (!text) return ''
  if (!designPreview) return text
  return text.replace(/\s*\(fixture\)\s*$/i, '').trim()
}