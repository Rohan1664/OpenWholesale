import { FiChevronDown, FiChevronLeft, FiChevronRight, FiChevronUp } from 'react-icons/fi'
import Loader from '../common/Loader'

const DataTable = ({ columns = [], rows = [], summaryRow = null, loading = false, rowKey = '_id', sortBy, sortOrder = 'asc', onSort, pagination, onPageChange, onPageSizeChange, emptyText = 'No records found', onRowClick, dense = false }) => {
  const page = pagination?.page || 1
  const pages = pagination?.pages || 1
  const total = pagination?.total || 0
  const pageSize = pagination?.pageSize || 20

  const sort = (column) => {
    if (!column.sortable || !onSort) return
    const field = column.sortKey || column.key
    onSort(field, sortBy === field && sortOrder === 'asc' ? 'desc' : 'asc')
  }

  const rowClick = (event, row) => {
    if (!onRowClick) return
    const target = event.target
    if (target?.closest?.('button,a,input,select,textarea,label')) return
    onRowClick(row)
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-white shadow-soft">
      <div className="scrollbar-thin min-h-0 min-w-0 flex-1 overflow-auto">
        {loading ? (
          <div className="flex h-full min-h-48 items-center justify-center"><Loader /></div>
        ) : (
          <table className="min-w-full border-separate border-spacing-0 text-sm">
            <thead className="sticky top-0 z-10 bg-cream">
              <tr>
                {columns.map((column) => {
                  const active = sortBy === (column.sortKey || column.key)
                  return (
                    <th key={column.key} className={`whitespace-nowrap border-b border-border text-left text-[10px] font-semibold uppercase tracking-wide text-secondary sm:text-xs ${dense ? 'py-2' : 'py-2.5 sm:py-3'} ${column.compact ? 'px-1.5 sm:px-2' : 'px-3 sm:px-4'}`}>
                      <button type="button" onClick={() => sort(column)} className={`inline-flex items-center gap-1 ${column.sortable ? 'hover:text-primary' : 'cursor-default'}`}>
                        {column.label}
                        {column.sortable && (active ? (sortOrder === 'asc' ? <FiChevronUp /> : <FiChevronDown />) : <span className="text-gray-300">↕</span>)}
                      </button>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {summaryRow && (
                <tr className="bg-cream-light font-bold text-dark">
                  {columns.map((column) => (
                    <td key={column.key} className={`border-b border-border align-middle ${dense ? 'py-1.5' : 'py-2.5 sm:py-3'} ${column.compact ? 'px-1.5 sm:px-2' : 'px-3 sm:px-4'} ${column.className || ''}`}>
                      {column.render ? column.render(summaryRow, -1) : (summaryRow?.[column.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              )}
              {rows.length === 0 ? (
                <tr><td colSpan={columns.length} className="px-3 py-12 text-center text-secondary sm:px-4 sm:py-16">{emptyText}</td></tr>
              ) : rows.map((row, index) => (
                <tr key={row?.[rowKey] || index} onClick={(event) => rowClick(event, row)} className={`hover:bg-cream-light ${onRowClick ? 'cursor-pointer' : ''}`}>
                  {columns.map((column) => (
                    <td key={column.key} className={`border-b border-border align-middle ${dense ? 'py-1.5' : 'py-2.5 sm:py-3'} ${column.compact ? 'px-1.5 sm:px-2' : 'px-3 sm:px-4'} ${column.className || ''}`}>
                      {column.render ? column.render(row, index) : (row?.[column.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-2 border-t border-border px-3 py-2.5 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-3 sm:text-sm">
        <div className="flex min-w-0 items-center justify-between gap-2 text-secondary sm:justify-start">
          <span className="whitespace-nowrap">{total} record{total === 1 ? '' : 's'}</span>
          {onPageSizeChange && (
            <select value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))} className="rounded-lg border border-border px-2 py-1.5 text-xs sm:text-sm">
              {[10, 20, 50, 100].map((value) => <option key={value} value={value}>{value} / page</option>)}
            </select>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <button type="button" disabled={page <= 1} onClick={() => onPageChange?.(page - 1)} className="rounded-lg border border-border p-1.5 disabled:opacity-40 sm:p-2"><FiChevronLeft /></button>
          <span className="min-w-20 text-center text-secondary sm:min-w-24">Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => onPageChange?.(page + 1)} className="rounded-lg border border-border p-1.5 disabled:opacity-40 sm:p-2"><FiChevronRight /></button>
        </div>
      </div>
    </div>
  )
}

export default DataTable
