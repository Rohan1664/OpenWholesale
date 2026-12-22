import { useEffect, useMemo, useState } from 'react'
import { FiMessageSquare, FiRefreshCw } from 'react-icons/fi'
import toast from 'react-hot-toast'
import feedbackService from '../../services/feedbackService'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDateTime } from '../../utils/formatDate'
import AdminListToolbar, { FilterSelect } from '../../components/admin/AdminListToolbar'

const Feedback = () => {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ search: '', status: '', rating: '', sortBy: 'newest' })
  const load = async () => {
    try { setLoading(true); setItems((await feedbackService.getAll()).data || []) }
    catch (error) { toast.error(error.response?.data?.message || 'Unable to load feedback') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const markReviewed = async (item) => {
    try {
      const response = await feedbackService.updateStatus(item._id, item.status === 'reviewed' ? 'new' : 'reviewed')
      setItems((rows) => rows.map((row) => row._id === item._id ? { ...row, status: response.data.status } : row))
    } catch (error) { toast.error(error.response?.data?.message || 'Unable to update feedback') }
  }


  const filteredItems = useMemo(() => {
    const term = filters.search.trim().toLowerCase()
    const rows = items.filter((item) => {
      const customer = item.customer?.shopName || item.customer?.name || ''
      const order = item.order?.orderNumber || ''
      const matchesSearch = !term || [customer, order, item.feedback, item.suggestion].some((value) => String(value || '').toLowerCase().includes(term))
      const matchesStatus = !filters.status || item.status === filters.status
      const matchesRating = !filters.rating || Number(item.rating) === Number(filters.rating)
      return matchesSearch && matchesStatus && matchesRating
    })
    return [...rows].sort((a, b) => {
      if (filters.sortBy === 'oldest') return new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
      if (filters.sortBy === 'rating_desc') return Number(b.rating || 0) - Number(a.rating || 0)
      if (filters.sortBy === 'rating_asc') return Number(a.rating || 0) - Number(b.rating || 0)
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    })
  }, [items, filters])

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><div><h1 className="flex items-center gap-2 text-2xl font-bold"><FiMessageSquare className="text-primary" /> Customer Feedback</h1><p className="text-sm text-secondary">Feedback and suggestions submitted after completed deliveries.</p></div><button onClick={load} className="btn-outline inline-flex items-center gap-2"><FiRefreshCw /> Refresh</button></div>
      <AdminListToolbar
        search={filters.search}
        onSearchChange={(value) => setFilters((current) => ({ ...current, search: value }))}
        searchPlaceholder="Search order, customer or feedback..."
        onReset={() => setFilters({ search: '', status: '', rating: '', sortBy: 'newest' })}
      >
        <FilterSelect label="Status" value={filters.status} onChange={(value) => setFilters((current) => ({ ...current, status: value }))}>
          <option value="">All status</option><option value="new">New</option><option value="reviewed">Reviewed</option>
        </FilterSelect>
        <FilterSelect label="Rating" value={filters.rating} onChange={(value) => setFilters((current) => ({ ...current, rating: value }))}>
          <option value="">All ratings</option><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option>
        </FilterSelect>
        <FilterSelect label="Sort" value={filters.sortBy} onChange={(value) => setFilters((current) => ({ ...current, sortBy: value }))}>
          <option value="newest">Newest</option><option value="oldest">Oldest</option><option value="rating_desc">Rating high-low</option><option value="rating_asc">Rating low-high</option>
        </FilterSelect>
      </AdminListToolbar>
      <div className="overflow-hidden rounded-2xl border border-border bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-cream text-xs uppercase text-secondary"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Rating</th><th className="px-4 py-3">Feedback</th><th className="px-4 py-3">Suggestion</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Status</th></tr></thead>
            <tbody className="divide-y divide-border">
              {loading ? <tr><td colSpan="7" className="p-10 text-center text-secondary">Loading...</td></tr> : !filteredItems.length ? <tr><td colSpan="7" className="p-10 text-center text-secondary">No customer feedback yet.</td></tr> : filteredItems.map((item) => <tr key={item._id} className="align-top hover:bg-cream-light/50">
                <td className="px-4 py-3"><p className="font-semibold">{item.order?.orderNumber || '-'}</p><p className="text-xs text-secondary">{item.order?.totalAmount != null ? formatCurrency(item.order.totalAmount) : ''}</p></td>
                <td className="px-4 py-3"><p className="font-semibold">{item.customer?.shopName || item.customer?.name || '-'}</p><p className="text-xs text-secondary">{item.customer?.phone || item.customer?.email || ''}</p></td>
                <td className="px-4 py-3 text-yellow-500">{'★'.repeat(item.rating)}<span className="text-gray-300">{'★'.repeat(5 - item.rating)}</span></td>
                <td className="max-w-xs px-4 py-3 whitespace-pre-wrap">{item.feedback || '—'}</td>
                <td className="max-w-xs px-4 py-3 whitespace-pre-wrap">{item.suggestion || '—'}</td>
                <td className="px-4 py-3 text-xs text-secondary">{formatDateTime(item.createdAt)}</td>
                <td className="px-4 py-3"><button onClick={() => markReviewed(item)} className={`rounded-full px-3 py-1 text-xs font-semibold ${item.status === 'reviewed' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>{item.status === 'reviewed' ? 'Reviewed' : 'New'}</button></td>
              </tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
export default Feedback
