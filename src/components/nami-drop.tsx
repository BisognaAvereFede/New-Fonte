import * as React from "react"

export function NamiDrop() {
  const [look, setLook] = React.useState({ x: 0, y: 0 })
  const [wink, setWink] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const dropRef = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    const move = (event: PointerEvent) => {
      const box = dropRef.current?.getBoundingClientRect()
      if (!box) return
      const dx = event.clientX - (box.left + box.width / 2)
      const dy = event.clientY - (box.top + box.height / 2)
      if (Math.hypot(dx, dy) > 500) return setLook({ x: 0, y: 0 })
      setLook({ x: Math.max(-4, Math.min(4, dx / 45)), y: Math.max(-3, Math.min(3, dy / 45)) })
    }
    const leave = () => setLook({ x: 0, y: 0 })
    window.addEventListener("pointermove", move)
    document.documentElement.addEventListener("pointerleave", leave)
    return () => { window.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave) }
  }, [])
  React.useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  return (
    <button ref={dropRef} className="nami-drop" type="button" aria-label="Saluta Nami" onClick={() => {
      setWink(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setWink(false), 500)
    }}>
      <span className="nami-drop__halo" />
      <NamiFigure look={look} wink={wink} animated />
    </button>
  )
}

export function NamiFigure({ look = { x: 0, y: 0 }, wink = false, animated = false }: { look?: { x: number; y: number }; wink?: boolean; animated?: boolean }) {
  const id = React.useId()
  return (
  <svg className={animated ? "nami-drop__figure" : "nami-avatar__figure"} viewBox={animated ? "0 0 180 200" : "-10 0 200 200"} aria-hidden="true">
    <defs>
      <radialGradient id={`${id}-body`} cx="48%" cy="38%" r="65%"><stop stopColor="#ffffff" /><stop offset=".45" stopColor="#f3fcff" /><stop offset=".78" stopColor="#c8ecff" /><stop offset="1" stopColor="#7ec8fb" /></radialGradient>
      <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#83b7db" /></linearGradient>
      <linearGradient id={`${id}-eye`} x1="0" y1="0" x2="0.2" y2="1"><stop stopColor="#318bd0" /><stop offset=".5" stopColor="#59c5f3" /><stop offset="1" stopColor="#88dcf6" /></linearGradient>
      <filter id={`${id}-eye-shadow`} x="-80%" y="-50%" width="260%" height="200%"><feGaussianBlur stdDeviation="2.5" /></filter>
      <filter id={`${id}-shadow`} x="-40%" y="-30%" width="180%" height="180%"><feGaussianBlur stdDeviation="8" /></filter>
    </defs>
    <path d="M90 13 C79 30 29 81 29 121 C29 158 56 181 90 181 C124 181 151 158 151 121 C151 81 101 30 90 13Z" fill="#60c5ff" opacity=".8" filter={`url(#${id}-shadow)`} />
    <ellipse cx="90" cy="178" rx="48" ry="9" fill="#4077a3" opacity=".15" filter={`url(#${id}-shadow)`} />
    <path d="M90 13 C79 30 29 81 29 121 C29 158 56 181 90 181 C124 181 151 158 151 121 C151 81 101 30 90 13Z" fill={`url(#${id}-body)`} stroke={`url(#${id}-rim)`} strokeWidth="1" />
    <path d="M54 91 C62 69 75 54 83 45" fill="none" stroke="white" strokeWidth="8" strokeLinecap="round" opacity=".57" />
    <g transform={`translate(${look.x} ${look.y})`} className={animated ? (wink ? "nami-drop__eyes nami-drop__eyes--wink" : "nami-drop__eyes") : undefined}>
      <rect x="66" y="110" width="14" height="25" rx="7" fill="#287bb9" opacity=".42" filter={`url(#${id}-eye-shadow)`} />
      <rect x="100" y="110" width="14" height="25" rx="7" fill="#287bb9" opacity=".42" filter={`url(#${id}-eye-shadow)`} />
      <rect x="66" y="110" width="14" height="25" rx="7" fill={`url(#${id}-eye)`} />
      <rect x="100" y="110" width="14" height="25" rx="7" fill={`url(#${id}-eye)`} />
    </g>
  </svg>
  )
}
