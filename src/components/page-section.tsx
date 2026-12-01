import type { ReactNode } from "react"

export function PageSectionHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return <div className="f-section-head"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action && <div className="f-section-head__action">{action}</div>}</div>
}
