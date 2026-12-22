import { useEffect, useRef, useState } from 'react'
import { FiCheck, FiChevronDown, FiX } from 'react-icons/fi'
import userService from '../../services/userService'
import useDebouncedValue from '../../hooks/useDebouncedValue'

const CustomerFilterDropdown = ({ value = '', onChange, label = 'Customer', allowClear = true, emptyLabel = 'All customers' }) => {
  const rootRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [customers, setCustomers] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const close = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const response = await userService.getAllUsers({
          role: 'customer',
          search: debouncedSearch || undefined,
          page: 1,
          pageSize: 10,
          sortBy: 'createdAt',
          sortOrder: 'desc',
        })
        if (!cancelled) setCustomers(response?.data?.users || [])
      } catch {
        if (!cancelled) setCustomers([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [open, debouncedSearch])

  useEffect(() => {
    if (!value) {
      setSelected(null)
      return
    }
    if (selected?._id === value) return
    let cancelled = false
    userService.getUserById(value)
      .then((response) => { if (!cancelled) setSelected(response?.data || null) })
      .catch(() => { if (!cancelled) setSelected(null) })
    return () => { cancelled = true }
  }, [value, selected?._id])

  const choose = (customer) => {
    setSelected(customer)
    onChange?.(customer?._id || '')
    setOpen(false)
    setSearch('')
  }

  const selectedLabel = selected
    ? selected.shopName || selected.ownerName || selected.name
    : value
      ? 'Selected customer'
      : emptyLabel

  return (
    <div ref={rootRef} className="relative min-w-0">
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-secondary">{label}</span>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex h-8 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-border bg-white px-2 text-left text-xs outline-none hover:border-primary"
      >
        <span className="min-w-0 flex-1 truncate">{selectedLabel}</span>
        <span className="flex shrink-0 items-center gap-1">
          {value && allowClear && (
            <span
              role="button"
              tabIndex={0}
              onClick={(event) => { event.stopPropagation(); choose(null) }}
              onKeyDown={(event) => { if (event.key === 'Enter') { event.stopPropagation(); choose(null) } }}
              className="rounded p-0.5 text-secondary hover:bg-gray-100"
              title="Clear customer"
            >
              <FiX />
            </span>
          )}
          <FiChevronDown className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-white shadow-xl sm:left-auto sm:right-0">
          <div className="border-b border-border p-2">
            <div className="relative">
              <input
                autoFocus
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search shop, owner, phone..."
                className="h-8 w-full rounded-lg border border-border px-2.5 text-xs outline-none focus:border-primary"
              />
            </div>
            <p className="mt-1 px-1 text-[11px] text-secondary">Showing first 10 customers. Type to search more.</p>
          </div>
          <div className="max-h-72 overflow-y-auto p-1">
            {allowClear && <button
              type="button"
              onClick={() => choose(null)}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-cream-light"
            >
              <span>{emptyLabel}</span>
              {!value && <FiCheck className="text-primary" />}
            </button>}
            {loading ? (
              <p className="px-3 py-5 text-center text-sm text-secondary">Loading customers...</p>
            ) : customers.length === 0 ? (
              <p className="px-3 py-5 text-center text-sm text-secondary">No customers found</p>
            ) : customers.map((customer) => (
              <button
                type="button"
                key={customer._id}
                onClick={() => choose(customer)}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-cream-light"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{customer.shopName || customer.ownerName || customer.name}</p>
                  <p className="truncate text-xs text-secondary">{customer.ownerName || customer.name} {customer.phone ? `• ${customer.phone}` : ''}</p>
                </div>
                {value === customer._id && <FiCheck className="shrink-0 text-primary" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default CustomerFilterDropdown
