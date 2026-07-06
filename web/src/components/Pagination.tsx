type Props = {
  offset: number
  pageSize: number
  total: number
  onChange: (offset: number) => void
}

export default function Pagination({ offset, pageSize, total, onChange }: Props) {
  if (total === 0) return null

  const first = offset + 1
  const last = Math.min(offset + pageSize, total)
  const hasPrev = offset > 0
  const hasNext = last < total

  return (
    <div className="pagination">
      <button
        className="page-btn"
        disabled={!hasPrev}
        onClick={() => onChange(Math.max(0, offset - pageSize))}
      >
        Prev
      </button>
      <span className="page-status mono">
        Showing {first}–{last} of {total}
      </span>
      <button
        className="page-btn"
        disabled={!hasNext}
        onClick={() => onChange(offset + pageSize)}
      >
        Next
      </button>
    </div>
  )
}
