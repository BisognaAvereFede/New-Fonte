// Icone Hugeicons (le stesse dei componenti AffectUI). Per i componenti che vogliono un nodo SVG.
import { createElement } from "react"

export type HugeIcon = readonly (readonly [string, { readonly [key: string]: string | number }])[]

export function Icon({ icon, size = 16, className }: { icon: HugeIcon; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true" focusable="false" className={className}>
      {icon.map(([tag, { key, ...attrs }], i) => createElement(tag, { ...attrs, key: String(key ?? i) }))}
    </svg>
  )
}
