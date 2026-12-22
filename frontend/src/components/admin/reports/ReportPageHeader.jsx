import { Link } from 'react-router-dom'
import { FiArrowLeft } from 'react-icons/fi'

const ReportPageHeader = ({ title, back = true, controls, actions }) => (
  <div className="shrink-0 border border-border bg-white px-3 py-3 sm:px-4">
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {back && (
            <Link
              to="/admin/reports"
              aria-label="Back to reports"
              title="Back to reports"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-border text-secondary transition hover:border-primary hover:text-primary"
            >
              <FiArrowLeft />
            </Link>
          )}
          <h1 className="truncate text-lg font-semibold text-dark sm:text-xl">{title}</h1>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {controls && <div className="flex flex-wrap items-end gap-2 border-t border-border pt-3">{controls}</div>}
    </div>
  </div>
)

export default ReportPageHeader
