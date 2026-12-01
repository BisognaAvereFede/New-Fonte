export function Logo({ markOnly = false, className = "" }: { markOnly?: boolean; className?: string }) {
  const asset = markOnly ? "fonte-goccia.svg" : "fonte-logo.svg"

  return (
    <span className={`f-logo ${className}`} role="img" aria-label="Fonte">
      <span
        className={markOnly ? "f-logo__mark" : "f-logo__wordmark"}
        style={{ maskImage: `url("${import.meta.env.BASE_URL}${asset}")` }}
        aria-hidden="true"
      />
    </span>
  )
}
