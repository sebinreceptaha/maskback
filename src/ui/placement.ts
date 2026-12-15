// True when a list of this height does not fit below the element but there is more room above it.
export function opensUp(el: HTMLElement | null, height: number): boolean {
  if (!el) return false
  const rect = el.getBoundingClientRect()
  const below = window.innerHeight - rect.bottom
  return below < height && rect.top > below
}
