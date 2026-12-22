import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FiEdit2, FiPlus, FiTruck } from 'react-icons/fi'
import toast from 'react-hot-toast'
import userService from '../../services/userService'
import DataTable from '../../components/admin/DataTable'
import AdminListToolbar, { FilterSelect } from '../../components/admin/AdminListToolbar'
import ViewModeToggle from '../../components/admin/ViewModeToggle'
import CardPagination from '../../components/admin/CardPagination'
import DeliveryPartnerFormModal from '../../components/admin/DeliveryPartnerFormModal'
import useDebouncedValue from '../../hooks/useDebouncedValue'
import { formatDate } from '../../utils/formatDate'

const initial = { search: '', isActive: '', documentStatus: '', sortBy: 'createdAt', sortOrder: 'desc', page: 1, pageSize: 20 }

const DeliveryPartners = () => {
  const navigate = useNavigate()
  const [query, setQuery] = useState(initial)
  const search = useDebouncedValue(query.search)
  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, pages: 1, total: 0 })
  const [loading, setLoading] = useState(false)
  const [view, setView] = useState('table')
  const [formModal, setFormModal] = useState({ open: false, partner: null })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const response = await userService.getAllUsers({
        role: 'delivery', search: search || undefined, isActive: query.isActive || undefined,
        documentStatus: query.documentStatus || undefined, sortBy: query.sortBy, sortOrder: query.sortOrder,
        page: query.page, pageSize: query.pageSize,
      })
      const data = response.data || {}
      setRows(data.users || [])
      setPagination({ page: data.page || 1, pageSize: data.pageSize || query.pageSize, pages: data.pages || 1, total: data.total || 0 })
    } catch (error) { toast.error(error?.response?.data?.message || 'Unable to load delivery partners') }
    finally { setLoading(false) }
  }, [search, query.isActive, query.documentStatus, query.sortBy, query.sortOrder, query.page, query.pageSize])

  useEffect(() => { load() }, [load])
  useEffect(() => { setQuery((q) => ({ ...q, page: 1 })) }, [search])

  const patch = (key, value) => setQuery((q) => ({ ...q, [key]: value, ...(key !== 'page' ? { page: 1 } : {}) }))

  const toggleActive = async (partner) => {
    try { await userService.updateUser(partner._id, { isActive: !partner.isActive, role: 'delivery' }); toast.success('Partner status updated'); load() }
    catch (error) { toast.error(error?.response?.data?.message || 'Unable to update partner') }
  }

  const completeDocs = (partner) => {
    const profile = partner.deliveryProfile || {}
    return Boolean(profile.aadhaarPhoto?.url && profile.panPhoto?.url && profile.licencePhoto?.url)
  }

  const columns = [
    { key: 'name', label: 'Name', sortable: true, render: (p) => <div className="flex min-w-44 items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream text-primary"><FiTruck /></div><div><p className="font-semibold">{p.name}</p><p className="text-xs text-secondary">{p.phone}</p></div></div> },
    { key: 'email', label: 'Email', sortable: true },
    { key: 'phone', label: 'Phone', sortable: true },
    { key: 'address', label: 'Address', render: (p) => <p className="max-w-64 truncate">{p.deliveryProfile?.address || '—'}</p> },
    { key: 'documents', label: 'Documents', render: (p) => <span className={`rounded-full px-2 py-1 text-xs font-semibold ${completeDocs(p) ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>{completeDocs(p) ? 'Complete' : 'Missing'}</span> },
    { key: 'createdAt', label: 'Joined', sortable: true, render: (p) => formatDate(p.createdAt) },
    { key: 'status', label: 'Status', render: (p) => <button type="button" onClick={() => toggleActive(p)} className={`rounded-full px-2 py-1 text-xs font-semibold ${p.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{p.isActive ? 'Active' : 'Inactive'}</button> },
    { key: 'actions', label: 'Actions', render: (p) => <button title="Edit" onClick={() => setFormModal({ open: true, partner: p })} className="rounded-lg border border-border p-2"><FiEdit2 /></button> },
  ]

  return <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden">
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold sm:text-2xl">Delivery Partners</h2><p className="text-xs text-secondary">Partner documents, table/card view, filtering, sorting and pagination</p></div><div className="flex items-center gap-2"><ViewModeToggle value={view} onChange={setView} /><button className="btn-primary flex items-center gap-2" onClick={() => setFormModal({ open: true, partner: null })}><FiPlus /> Add Partner</button></div></div>

    <AdminListToolbar search={query.search} onSearchChange={(v) => patch('search', v)} searchPlaceholder="Search name, phone, email, PAN, Aadhaar..." onReset={() => setQuery(initial)}>
      <FilterSelect label="Status" value={query.isActive} onChange={(v) => patch('isActive', v)}><option value="">All status</option><option value="true">Active</option><option value="false">Inactive</option></FilterSelect>
      <FilterSelect label="Documents" value={query.documentStatus} onChange={(v) => patch('documentStatus', v)}><option value="">All documents</option><option value="complete">Complete</option><option value="missing">Missing</option></FilterSelect>
      <FilterSelect label="Sort" value={query.sortBy} onChange={(v) => patch('sortBy', v)}><option value="createdAt">Joined</option><option value="name">Name</option><option value="email">Email</option><option value="phone">Phone</option></FilterSelect>
      <FilterSelect label="Order" value={query.sortOrder} onChange={(v) => patch('sortOrder', v)}><option value="desc">Descending</option><option value="asc">Ascending</option></FilterSelect>
    </AdminListToolbar>

    {view === 'table' ? <DataTable columns={columns} rows={rows} loading={loading} onRowClick={(partner) => navigate(`/admin/delivery-partners/${partner._id}`)} sortBy={query.sortBy} sortOrder={query.sortOrder} onSort={(sortBy, sortOrder) => setQuery((q) => ({ ...q, sortBy, sortOrder, page: 1 }))} pagination={pagination} onPageChange={(page) => patch('page', page)} onPageSizeChange={(pageSize) => setQuery((q) => ({ ...q, pageSize, page: 1 }))} /> : <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden"><div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">{loading ? <div className="flex h-full items-center justify-center text-secondary">Loading delivery partners...</div> : rows.length === 0 ? <div className="rounded-xl border border-border bg-white p-12 text-center text-secondary">No delivery partners found</div> : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{rows.map((partner) => <article key={partner._id} onClick={() => navigate(`/admin/delivery-partners/${partner._id}`)} className="cursor-pointer rounded-xl border border-border bg-white p-4 shadow-soft transition hover:border-primary/40"><div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-cream text-primary"><FiTruck /></div><div className="min-w-0 flex-1"><h3 className="truncate font-semibold">{partner.name}</h3><p className="truncate text-xs text-secondary">{partner.email}</p><p className="text-xs text-secondary">{partner.phone}</p></div><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${partner.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{partner.isActive ? 'Active' : 'Inactive'}</span></div><p className="mt-3 line-clamp-2 text-sm text-secondary">{partner.deliveryProfile?.address || 'No address'}</p><div className="mt-4 flex items-center justify-between border-t border-border pt-3"><span className={`text-xs font-semibold ${completeDocs(partner) ? 'text-green-700' : 'text-amber-700'}`}>{completeDocs(partner) ? 'Documents complete' : 'Documents missing'}</span><button title="Edit" onClick={(e) => { e.stopPropagation(); setFormModal({ open: true, partner }) }} className="rounded-lg border border-border p-2"><FiEdit2 /></button></div></article>)}</div>}</div><CardPagination pagination={pagination} onPageChange={(page) => patch('page', page)} onPageSizeChange={(pageSize) => setQuery((q) => ({ ...q, pageSize, page: 1 }))} /></div>}

    <DeliveryPartnerFormModal isOpen={formModal.open} partner={formModal.partner} onClose={() => setFormModal({ open: false, partner: null })} onSaved={load} />
  </div>
}

export default DeliveryPartners
