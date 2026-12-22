import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { FiPackage, FiDownload, FiFileText, FiStar, FiRefreshCw, FiChevronLeft, FiChevronRight, FiPhone } from 'react-icons/fi'
import toast from 'react-hot-toast'
import { getMyOrders } from '../../redux/slices/orderSlice'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import Loader from '../../components/common/Loader'
import Modal from '../../components/common/Modal'
import orderService from '../../services/orderService'
import invoiceService from '../../services/invoiceService'
import feedbackService from '../../services/feedbackService'
import pageContentService from '../../services/pageContentService'
import { downloadBlobResponse } from '../../utils/downloadFile'

const PAGE_SIZE = 10
const normalFlow = ['placed', 'confirmed', 'packed', 'assigned', 'picked_up', 'out_for_delivery', 'delivered']
const pretty = (value = '') => String(value || '').replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())

const getFlowSummary = (order) => {
  const current = order.orderStatus || 'placed'
  if (current === 'cancelled') {
    const previous = [...(order.statusHistory || [])].reverse().find((entry) => entry.status && entry.status !== 'cancelled')?.status
    return { previous: previous || 'placed', current, next: '—' }
  }
  if (current === 'returned') return { previous: 'delivered', current, next: 'refunded' }
  if (current === 'refunded') return { previous: 'returned', current, next: 'complete' }

  const index = Math.max(0, normalFlow.indexOf(current))
  return {
    previous: index > 0 ? normalFlow[index - 1] : '—',
    current,
    next: index < normalFlow.length - 1 ? normalFlow[index + 1] : 'complete'
  }
}

const Orders = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { orders, creditSummary, isLoading } = useSelector((state) => state.order)
  const [page, setPage] = useState(1)
  const [feedbackOrder, setFeedbackOrder] = useState(null)
  const [rating, setRating] = useState(5)
  const [feedback, setFeedback] = useState('')
  const [suggestion, setSuggestion] = useState('')
  const [savingFeedback, setSavingFeedback] = useState(false)
  const [adminContact, setAdminContact] = useState({ name: 'OpenWholesale', phone: '' })

  useEffect(() => { dispatch(getMyOrders()) }, [dispatch])
  useEffect(() => {
    let active = true
    pageContentService.getPageContent('contact').then((response) => {
      if (!active) return
      const content = response?.data?.content || {}
      const primary = content.contactPersons?.[0]
      setAdminContact({
        name: primary?.name || content.whatsappLabel || content.companyName || 'OpenWholesale',
        phone: primary?.phone || content.whatsappNumber || '',
      })
    }).catch(() => {})
    return () => { active = false }
  }, [])

  const filtered = useMemo(() => [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), [orders])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginatedOrders = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const stats = useMemo(() => ({
    total: orders.length,
    completed: orders.filter((o) => o.orderStatus === 'delivered').length,
    credit: Number(creditSummary?.credits || 0),
    creditLimit: Number(creditSummary?.creditLimit || 0),
    unlimited: Boolean(creditSummary?.unlimited),
  }), [orders, creditSummary])

  const downloadQuotation = async (order) => {
    try { downloadBlobResponse(await orderService.downloadQuotation(order._id), `${order.orderNumber}-quotation.pdf`) }
    catch (error) { toast.error(error.response?.data?.message || 'Quotation download failed') }
  }
  const downloadInvoice = async (order) => {
    if (order.orderStatus !== 'delivered') return toast.error('Invoice is available only after delivery')
    try { downloadBlobResponse(await invoiceService.getInvoicePdf(order._id, true), `${order.orderNumber}-invoice.pdf`) }
    catch (error) { toast.error(error.response?.data?.message || 'Invoice download failed') }
  }
  const submitFeedback = async (e) => {
    e.preventDefault()
    if (!feedbackOrder) return
    try {
      setSavingFeedback(true)
      await feedbackService.submit({ orderId: feedbackOrder._id, rating, feedback, suggestion })
      toast.success('Feedback and suggestion submitted')
      setFeedbackOrder(null); setFeedback(''); setSuggestion(''); setRating(5)
    } catch (error) { toast.error(error.response?.data?.message || 'Could not submit feedback') }
    finally { setSavingFeedback(false) }
  }

  if (isLoading && !orders.length) return <Loader />

  return (
    <div className="container-custom py-6 sm:py-8">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div><h1 className="flex items-center gap-2 text-2xl font-bold"><FiPackage className="text-primary" /> My Orders</h1><p className="mt-1 text-sm text-secondary">Wholesale purchases, quotations, invoices and outstanding credit in one place.</p></div>
        <button onClick={() => dispatch(getMyOrders())} className="btn-outline inline-flex items-center gap-2 self-start"><FiRefreshCw /> Refresh</button>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-white p-4"><p className="text-xs font-semibold uppercase text-secondary">Total Orders</p><p className="mt-1 text-2xl font-bold text-primary">{stats.total}</p></div>
        <div className="rounded-2xl border border-border bg-white p-4"><p className="text-xs font-semibold uppercase text-secondary">Completed Orders</p><p className="mt-1 text-2xl font-bold text-green-600">{stats.completed}</p></div>
        <div className="rounded-2xl border border-border bg-white p-4"><p className="text-xs font-semibold uppercase text-secondary">Credits</p><p className="mt-1 text-2xl font-bold text-orange-600">{formatCurrency(stats.credit)}</p></div>
        <div className="rounded-2xl border border-border bg-white p-4"><p className="text-xs font-semibold uppercase text-secondary">Credit Limit</p><p className="mt-1 text-2xl font-bold text-primary">{stats.unlimited ? '∞ Unlimited' : formatCurrency(stats.creditLimit)}</p></div>
      </div>

      <main>

          <div className="space-y-4">
            {!filtered.length && <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center text-secondary">No orders found.</div>}
            {paginatedOrders.map((order) => {
              const first = order.items?.[0]
              const image = first?.image || '/placeholder.png'
              const delivered = order.orderStatus === 'delivered'
              const flow = getFlowSummary(order)
              const deliveryContact = order.deliveryPartner?.name
                ? { name: order.deliveryPartner.name, phone: order.deliveryPartner.phone || '' }
                : adminContact
              return (
                <article
                  key={order._id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/orders/${order._id}`)}
                  onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') navigate(`/orders/${order._id}`) }}
                  className="cursor-pointer rounded-2xl border border-border bg-white p-4 shadow-sm transition hover:border-primary/30 hover:shadow-md"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                    <img src={image} alt={first?.name || 'Order'} className="h-20 w-20 rounded-xl border border-border object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className={`font-bold ${delivered ? 'text-green-700' : 'text-primary'}`}>{pretty(order.orderStatus)}</span><span className="text-xs text-secondary">{formatDate(order.deliveredAt || order.createdAt)}</span></div>
                      <p className="mt-1 font-semibold text-dark">{order.orderNumber}</p>
                      <p className="text-sm text-secondary">{first?.name || 'Products'} {order.items?.length > 1 ? `+ ${order.items.length - 1} more product lines` : ''} · {order.items?.reduce((sum, i) => sum + Number(i.quantity || 0), 0)} units</p>
                      <div className="mt-2 flex flex-wrap gap-3 text-xs"><span>Total: <b>{formatCurrency(order.totalAmount)}</b></span><span>Paid: <b className="text-green-700">{formatCurrency(order.paidAmount || 0)}</b></span><span>To Pay: <b className="text-orange-700">{formatCurrency(order.remainingAmount || 0)}</b></span></div>
                      <div className="mt-2 inline-flex flex-wrap items-center gap-1.5 rounded-lg bg-gray-50 px-2.5 py-1.5 text-xs text-secondary"><FiPhone className="text-primary" /><span>{order.deliveryPartner ? 'Assigned Partner' : 'Admin Contact'}:</span><b className="text-dark">{deliveryContact.name}</b>{deliveryContact.phone && <span>· {deliveryContact.phone}</span>}</div>
                    </div>

                    <div className="w-full rounded-xl border border-border bg-cream-light/40 p-3 lg:w-[330px]">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-secondary">Status Flow</p>
                      <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2 text-center">
                        <StatusBox label="Last" status={flow.previous} />
                        <span className="text-secondary">→</span>
                        <StatusBox label="Current" status={flow.current} active />
                        <span className="text-secondary">→</span>
                        <StatusBox label="Next" status={flow.next} />
                      </div>
                    </div>
                  </div>
                  <div onClick={(event) => event.stopPropagation()} className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                    <button onClick={() => downloadQuotation(order)} className="btn-outline inline-flex items-center gap-2 px-3 py-2 text-xs"><FiDownload /> Quotation</button>
                    {delivered && <button onClick={() => downloadInvoice(order)} className="btn-outline inline-flex items-center gap-2 px-3 py-2 text-xs"><FiFileText /> Invoice</button>}
                    {delivered && <button onClick={() => setFeedbackOrder(order)} className="btn-outline inline-flex items-center gap-2 px-3 py-2 text-xs"><FiStar /> Feedback & Suggestion</button>}
                  </div>
                </article>
              )
            })}
          </div>

          {filtered.length > 0 && (
            <div className="mt-5 flex flex-col gap-3 rounded-xl border border-border bg-white px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span className="text-secondary">Showing {(currentPage - 1) * PAGE_SIZE + 1}-{Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} orders · 10 per page</span>
              <div className="flex items-center gap-2">
                <button type="button" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-border p-2 disabled:opacity-40"><FiChevronLeft /></button>
                <span className="min-w-24 text-center text-secondary">Page {currentPage} of {totalPages}</span>
                <button type="button" disabled={currentPage >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} className="rounded-lg border border-border p-2 disabled:opacity-40"><FiChevronRight /></button>
              </div>
            </div>
          )}
      </main>

      <Modal isOpen={Boolean(feedbackOrder)} onClose={() => setFeedbackOrder(null)} title={`Feedback for ${feedbackOrder?.orderNumber || ''}`}>
        <form onSubmit={submitFeedback} className="space-y-4">
          <div><label className="mb-2 block text-sm font-semibold">Rating</label><div className="flex gap-1">{[1,2,3,4,5].map((star) => <button key={star} type="button" onClick={() => setRating(star)} className={`text-2xl ${star <= rating ? 'text-yellow-500' : 'text-gray-300'}`}>★</button>)}</div></div>
          <div><label className="mb-1 block text-sm font-semibold">Feedback</label><textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} rows="3" className="input-field" placeholder="Tell us about the completed order" /></div>
          <div><label className="mb-1 block text-sm font-semibold">Suggestion</label><textarea value={suggestion} onChange={(e) => setSuggestion(e.target.value)} rows="3" className="input-field" placeholder="What can we improve for your shop/business?" /></div>
          <button disabled={savingFeedback} className="btn-primary w-full">{savingFeedback ? 'Submitting...' : 'Submit Feedback'}</button>
        </form>
      </Modal>
    </div>
  )
}

const StatusBox = ({ label, status, active = false }) => (
  <div className={`min-w-0 rounded-lg border px-2 py-2 ${active ? 'border-primary bg-white' : 'border-border bg-white/70'}`}>
    <p className="text-[9px] uppercase text-secondary">{label}</p>
    <p className={`mt-0.5 truncate text-[11px] font-bold ${active ? 'text-primary' : 'text-dark'}`}>{pretty(status)}</p>
  </div>
)

export default Orders
