import { Children, cloneElement, isValidElement, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FiFilter, FiX } from 'react-icons/fi'

const hasValue = (value) => value !== undefined && value !== null && value !== '' && value !== 'all'

const countActiveValues = (children) => Children.toArray(children).reduce((count, child) => {
  if (!isValidElement(child)) return count
  const label = String(child.props?.label || '').toLowerCase()
  if (label.includes('sort') || label === 'order') return count
  const value = child.props?.value
  return count + (hasValue(value) ? 1 : 0)
}, 0)

const AdminListToolbar = ({ search, onSearchChange, searchPlaceholder = 'Search...', children, onReset }) => {
  const [filterOpen, setFilterOpen] = useState(false)
  const [popupStyle, setPopupStyle] = useState({})
  const filterRef = useRef(null)
  const filterButtonRef = useRef(null)
  const popupRef = useRef(null)
  const childArray = useMemo(() => Children.toArray(children), [children])
  const activeFilterCount = useMemo(() => countActiveValues(childArray), [childArray])

  const positionPopup = useCallback(() => {
    if (!filterButtonRef.current || typeof window === 'undefined') return
    const rect = filterButtonRef.current.getBoundingClientRect()
    const edge = 8
    const width = Math.min(576, Math.max(0, window.innerWidth - (edge * 2)))
    const left = Math.max(edge, Math.min(rect.right - width, window.innerWidth - width - edge))
    const maxPopupHeight = Math.max(224, Math.min(520, window.innerHeight - (edge * 2)))
    const belowSpace = window.innerHeight - rect.bottom - edge - 6
    const aboveSpace = rect.top - edge - 6
    const openAbove = belowSpace < Math.min(300, maxPopupHeight) && aboveSpace > belowSpace
    const availableHeight = Math.max(180, Math.min(maxPopupHeight, openAbove ? aboveSpace : belowSpace))
    const top = openAbove
      ? Math.max(edge, rect.top - availableHeight - 6)
      : Math.max(edge, Math.min(rect.bottom + 6, window.innerHeight - availableHeight - edge))

    setPopupStyle({ left, top, width, minWidth: Math.min(288, width), minHeight: Math.min(224, availableHeight), maxHeight: availableHeight })
  }, [])

  useEffect(() => {
    if (!filterOpen) return undefined
    positionPopup()
    const close = (event) => {
      if (filterRef.current?.contains(event.target) || popupRef.current?.contains(event.target)) return
      setFilterOpen(false)
    }
    const escape = (event) => { if (event.key === 'Escape') setFilterOpen(false) }
    const reposition = () => positionPopup()
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    window.addEventListener('resize', reposition)
    window.addEventListener('scroll', reposition, true)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
      window.removeEventListener('resize', reposition)
      window.removeEventListener('scroll', reposition, true)
    }
  }, [filterOpen, positionPopup])

  const clear = () => {
    onReset?.()
    setFilterOpen(false)
  }

  const popup = filterOpen && typeof document !== 'undefined'
    ? createPortal(
      <div
        ref={popupRef}
        className="fixed z-[9999] overflow-y-auto rounded-xl border border-border bg-white p-3 shadow-2xl"
        style={popupStyle}
      >
        <div className="grid min-w-0 grid-cols-2 gap-2.5">
          {childArray.map((child, index) => isValidElement(child)
            ? cloneElement(child, { key: child.key || index, compact: true })
            : child)}
          <div className="col-span-2 flex items-center justify-end gap-2 border-t border-border pt-2.5">
            <button type="button" onClick={() => setFilterOpen(false)} className="h-8 rounded-lg bg-primary px-3 text-xs font-medium text-white hover:opacity-90">Done</button>
          </div>
        </div>
      </div>,
      document.body,
    )
    : null

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      <input
        value={search}
        onChange={(event) => onSearchChange?.(event.target.value)}
        placeholder={searchPlaceholder}
        className="input-field h-8 min-w-0 flex-1 px-3 py-0 text-xs sm:max-w-xs"
        style={{ minHeight: '2rem' }}
      />

      {childArray.length > 0 && (
        <div ref={filterRef} className="relative shrink-0">
          <button
            ref={filterButtonRef}
            type="button"
            onClick={() => { if (!filterOpen) positionPopup(); setFilterOpen((open) => !open) }}
            className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition ${filterOpen || activeFilterCount ? 'border-primary text-primary' : 'border-border bg-white text-dark hover:bg-cream'}`}
          >
            <FiFilter className="h-3.5 w-3.5" />
            Filter
            {activeFilterCount > 0 && <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] leading-none text-white">{activeFilterCount}</span>}
          </button>
          {popup}
        </div>
      )}

      {onReset && (
        <button
          type="button"
          onClick={clear}
          className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border bg-white px-2.5 text-xs font-medium text-secondary transition hover:bg-cream hover:text-dark"
        >
          <FiX className="h-3.5 w-3.5" />
          Clear
        </button>
      )}
    </div>
  )
}

export const FilterSelect = ({ label, value, onChange, children }) => (
  <label className="min-w-0">
    <span className="mb-1 block truncate text-[10px] font-semibold uppercase tracking-wide text-secondary">{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)} className="h-8 w-full min-w-0 rounded-lg border border-border bg-white px-2 text-xs outline-none focus:border-primary">
      {children}
    </select>
  </label>
)

export default AdminListToolbar
