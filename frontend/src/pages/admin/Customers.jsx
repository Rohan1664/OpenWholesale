import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiEdit2, FiMapPin, FiPlus } from 'react-icons/fi'
import toast from 'react-hot-toast'
import DataTable from '../../components/admin/DataTable'
import AdminListToolbar, { FilterSelect } from '../../components/admin/AdminListToolbar'
import CustomerFormModal from '../../components/admin/CustomerFormModal'
import ReloadButton from '../../components/admin/ReloadButton'
import userService from '../../services/userService'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { formatCurrency } from '../../utils/formatCurrency'
import useStaffContext from '../../hooks/useStaffContext'
import { CACHE_TTL, adminCacheKey, invalidateAdminCache, readAdminCache, writeAdminCache } from '../../stores/useAdminCacheStore'

const initial = { search: '', active: '', area: '', location: '', sortBy: 'createdAt', sortOrder: 'desc', page: 1, pageSize: 20 }
const Customers = () => {
  const navigate = useNavigate()
  const { basePath } = useStaffContext()
  const [query, setQuery] = useState(initial)
  const search = useDebouncedValue(query.search)
  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, pages: 1, total: 0 })
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState({ open: false, customer: null })

  const load = useCallback(async (force = false) => {
    const params = { role: 'customer', search: search || undefined, isActive: query.active || undefined, isUrban: query.area || undefined, locationStatus: query.location || undefined, sortBy: query.sortBy, sortOrder: query.sortOrder, page: query.page, pageSize: query.pageSize }
    const cacheKey = adminCacheKey('customers', params)
    if (!force) {
      const cached = readAdminCache(cacheKey, CACHE_TTL.THREE_HOURS)
      if (cached) {
        setRows(cached.users || [])
        setPagination({ page: cached.page || 1, pageSize: cached.pageSize || query.pageSize, pages: cached.pages || 1, total: cached.total || 0 })
        setLoading(false)
        return
      }
    }
    setLoading(true)
    try {
      const response = await userService.getAllUsers(params)
      const data = response.data || {}
      setRows(data.users || [])
      setPagination({ page: data.page || 1, pageSize: data.pageSize || query.pageSize, pages: data.pages || 1, total: data.total || 0 })
      writeAdminCache(cacheKey, data)
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to load customers') }
    finally { setLoading(false) }
  }, [search, query.active, query.area, query.location, query.sortBy, query.sortOrder, query.page, query.pageSize])
  useEffect(() => { load() }, [load])
  useEffect(() => { setQuery((q) => ({ ...q, page: 1 })) }, [search])
  const patch = (key, value) => setQuery((q) => ({ ...q, [key]: value, ...(key !== 'page' ? { page: 1 } : {}) }))
  const handleCustomerSaved = async () => { invalidateAdminCache('customers'); invalidateAdminCache('dashboard'); await load(true) }

  const toggleActive = async (customer) => {
    try { await userService.updateUser(customer._id, { isActive: !customer.isActive }); toast.success(customer.isActive ? 'Customer disabled' : 'Customer enabled'); invalidateAdminCache('customers'); invalidateAdminCache('dashboard'); await load(true) }
    catch (error) { toast.error(error?.response?.data?.message || 'Unable to update customer') }
  }

  const columns = [
    { key: 'shopName', label: 'Shop', sortable: true, render: (c) => <div className="flex min-w-48 items-center gap-3">{c.shopImage?.url ? <img src={c.shopImage.url} alt="" className="h-10 w-10 rounded-lg object-cover" /> : <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cream">🏪</div>}<div><p className="font-semibold">{c.shopName || '—'}</p><p className="text-xs text-secondary">{c.ownerName || c.name}</p></div></div> },
    { key: 'phone', label: 'Contact', render: (c) => <div className="min-w-44"><p>{c.phone}</p><p className="text-xs text-secondary">{c.email}</p></div> },
    { key: 'isUrban', label: 'Pricing Area', render: (c) => <span className={`rounded-full px-2 py-1 text-xs font-semibold ${c.isUrban ? 'bg-blue-50 text-blue-700' : 'bg-green-50 text-green-700'}`}>{c.isUrban ? 'Urban' : 'Rural'}</span> },
    { key: 'totalOrders', label: 'Orders', sortable: true, render: (c) => c.totalOrders || 0 },
    { key: 'openingCredit', label: 'Opening Credit', sortable: true, render: (c) => formatCurrency(c.openingCredit || 0) },
    { key: 'outstandingBalance', label: 'Credits', sortable: true, render: (c) => <span className={(c.outstandingBalance || 0) > 0 ? 'font-semibold text-red-600' : 'text-green-700'}>{formatCurrency(c.outstandingBalance || 0)}</span> },
    { key: 'creditLimit', label: 'Credit Limit', sortable: true, render: (c) => Number(c.creditLimit || 0) <= 0 ? <span className="text-lg font-bold text-primary">∞</span> : formatCurrency(c.creditLimit) },
    { key: 'actions', label: 'Actions', render: (c) => <button onClick={() => setModal({ open: true, customer: c })} className="rounded-lg border border-border p-2 hover:bg-cream"><FiEdit2 /></button> },
  ]

  return <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
    <div className="flex shrink-0 items-center justify-between gap-3"><div><h2 className="text-xl font-bold sm:text-2xl">Customers</h2><p className="text-xs text-secondary">Shop registration, contacts, price area and location</p></div><div className="flex items-center gap-2"><ReloadButton onClick={() => load(true)} loading={loading} /><button onClick={() => setModal({ open: true, customer: null })} className="btn-primary flex items-center gap-2"><FiPlus /> Add Customer</button></div></div>
    <AdminListToolbar search={query.search} onSearchChange={(v) => patch('search', v)} searchPlaceholder="Search shop, owner, phone, email, contact..." onReset={() => setQuery(initial)}>
      <FilterSelect label="Status" value={query.active} onChange={(v) => patch('active', v)}><option value="">All status</option><option value="true">Active</option><option value="false">Inactive</option></FilterSelect>
      <FilterSelect label="Pricing Area" value={query.area} onChange={(v) => patch('area', v)}><option value="">Urban + Rural</option><option value="true">Urban</option><option value="false">Rural</option></FilterSelect>
      <FilterSelect label="Location" value={query.location} onChange={(v) => patch('location', v)}><option value="">All locations</option><option value="captured">Captured</option><option value="missing">Missing</option></FilterSelect>
    </AdminListToolbar>
    <DataTable columns={columns} rows={rows} loading={loading} sortBy={query.sortBy} sortOrder={query.sortOrder} onSort={(sortBy, sortOrder) => setQuery((q) => ({ ...q, sortBy, sortOrder, page: 1 }))} pagination={pagination} onPageChange={(page) => patch('page', page)} onPageSizeChange={(pageSize) => setQuery((q) => ({ ...q, pageSize, page: 1 }))} onRowClick={(customer) => navigate(`${basePath}/customers/${customer._id}`)} />
    <CustomerFormModal isOpen={modal.open} customer={modal.customer} onClose={() => setModal({ open: false, customer: null })} onSaved={handleCustomerSaved} />
  </div>
}
export default Customers
