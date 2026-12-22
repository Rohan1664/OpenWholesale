// frontend/src/pages/admin/Contacts.jsx
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import {
  FiMail,
    FiFilter,
  FiEye,
  FiTrash2,
  FiCheckCircle,
  FiClock,
  FiMessageSquare,
  FiUser,
  FiPhone,
  FiCalendar,
  FiChevronDown,
  FiChevronUp,
  FiDownload,
  FiExternalLink,
  FiInfo,
  FiSend,
  FiX,
} from 'react-icons/fi'
import contactService from '../../services/contactService'
import toast from 'react-hot-toast'
import { formatDate, formatDateTime } from '../../utils/formatDate'
import Modal from '../../components/common/Modal'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import ReloadButton from '../../components/admin/ReloadButton'
import { CACHE_TTL, adminCacheKey, invalidateAdminCache, readAdminCache, writeAdminCache } from '../../stores/useAdminCacheStore'

const Contacts = () => {
  const { t } = useTranslation()
  const [contacts, setContacts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [selectedContact, setSelectedContact] = useState(null)
  const [isViewModalOpen, setIsViewModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [deleteId, setDeleteId] = useState(null)
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 1 })
  const [statusFilter, setStatusFilter] = useState('all')
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Reply modal state
  const [isReplyModalOpen, setIsReplyModalOpen] = useState(false)
  const [replyData, setReplyData] = useState({
    subject: '',
    message: '',
  })
  const [isSendingReply, setIsSendingReply] = useState(false)

  // Define the official company email
  const COMPANY_EMAIL = import.meta.env.VITE_SMTP_USER || 'support@example.invalid'

  useEffect(() => {
    fetchContacts()
  }, [pagination.page, statusFilter])

  const fetchContacts = async (force = false) => {
    const params = { page: pagination.page, limit: 20, status: statusFilter === 'all' ? undefined : statusFilter }
    const cacheKey = adminCacheKey('contacts', params)
    if (!force) {
      const cached = readAdminCache(cacheKey, CACHE_TTL.TWELVE_HOURS)
      if (cached) {
        setContacts(cached.data || [])
        setPagination(cached.pagination || { page: 1, total: 0, pages: 1 })
        setIsLoading(false)
        setIsRefreshing(false)
        return
      }
    }
    setIsLoading(true)
    try {
      const response = await contactService.getContacts(params)
      setContacts(response.data || [])
      setPagination(response.pagination || { page: 1, total: 0, pages: 1 })
      writeAdminCache(cacheKey, { data: response.data || [], pagination: response.pagination || { page: 1, total: 0, pages: 1 } })
    } catch (error) {
      console.error('Error fetching contacts:', error)
      toast.error('Failed to load contacts')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  const handleRefresh = () => {
    setIsRefreshing(true)
    fetchContacts(true)
  }

  const handleViewContact = async (contact) => {
    setSelectedContact(contact)
    setIsViewModalOpen(true)
    if (!contact.isRead) {
      try {
        await contactService.updateContactStatus(contact._id, { isRead: true })
        invalidateAdminCache('contacts')
        await fetchContacts(true)
      } catch (error) {
        console.error('Error marking as read:', error)
      }
    }
  }

  const handleDeleteContact = async () => {
    try {
      await contactService.deleteContact(deleteId)
      toast.success('Contact message deleted')
      invalidateAdminCache('contacts')
      await fetchContacts(true)
    } catch (error) {
      toast.error('Failed to delete contact')
    } finally {
      setIsDeleteDialogOpen(false)
      setDeleteId(null)
    }
  }

  const handleStatusChange = async (id, newStatus) => {
    try {
      await contactService.updateContactStatus(id, { status: newStatus })
      toast.success(`Status updated to ${newStatus}`)
      invalidateAdminCache('contacts')
      await fetchContacts(true)
    } catch (error) {
      toast.error('Failed to update status')
    }
  }

  const getStatusBadge = (status) => {
    const configs = {
      pending: { color: 'bg-yellow-100 text-yellow-800', label: 'Pending' },
      read: { color: 'bg-blue-100 text-blue-800', label: 'Read' },
      replied: { color: 'bg-green-100 text-green-800', label: 'Replied' },
      archived: { color: 'bg-gray-100 text-gray-800', label: 'Archived' },
    }
    const config = configs[status] || configs.pending
    return <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>{config.label}</span>
  }

  // Open reply modal
  const openReplyModal = (contact) => {
    setSelectedContact(contact)
    setReplyData({
      subject: `Re: ${contact.subject || 'Inquiry'}`,
      message: '',
    })
    setIsReplyModalOpen(true)
  }

  // Handle reply submit
  const handleReplySubmit = async (e) => {
    e.preventDefault()
    if (!replyData.message.trim()) {
      toast.error('Please enter a reply message')
      return
    }

    setIsSendingReply(true)
    try {
      await contactService.replyToContact(selectedContact._id, {
        replyMessage: replyData.message,
        subject: replyData.subject,
      })
      toast.success('Reply sent successfully!')
      setIsReplyModalOpen(false)
      setReplyData({ subject: '', message: '' })
      invalidateAdminCache('contacts')
      await fetchContacts(true)
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Failed to send reply')
    } finally {
      setIsSendingReply(false)
    }
  }

  
  const filteredContacts = contacts.filter(contact => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    return (
      contact.name?.toLowerCase().includes(term) ||
      contact.email?.toLowerCase().includes(term) ||
      contact.subject?.toLowerCase().includes(term) ||
      contact.message?.toLowerCase().includes(term)
    )
  })

  const unreadCount = contacts.filter(c => !c.isRead).length

  return (
    <div className="p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-dark flex items-center gap-2">
            <FiMail className="text-primary" />
            Contact Messages
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <ReloadButton onClick={handleRefresh} loading={isRefreshing} />
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search by name, email, subject..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-border bg-white px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
          />
        </div>
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPagination(prev => ({ ...prev, page: 1 }))
            }}
            className="appearance-none rounded-xl border border-border bg-white px-3 py-2.5 pr-8 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="read">Read</option>
            <option value="replied">Replied</option>
            <option value="archived">Archived</option>
          </select>
          <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary h-4 w-4 pointer-events-none" />
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="bg-white rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-bold text-primary">{pagination.total || 0}</p>
          <p className="text-xs text-secondary">Total Messages</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-bold text-yellow-600">{contacts.filter(c => c.status === 'pending').length}</p>
          <p className="text-xs text-secondary">Pending</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">{contacts.filter(c => c.status === 'read').length}</p>
          <p className="text-xs text-secondary">Read</p>
        </div>
        <div className="bg-white rounded-xl border border-border p-4 text-center">
          <p className="text-2xl font-bold text-green-600">{contacts.filter(c => c.status === 'replied').length}</p>
          <p className="text-xs text-secondary">Replied</p>
        </div>
      </div>

      

      {/* Contacts Table */}
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream border-b border-border">
              <tr>
                <th className="px-4 py-3 font-semibold text-secondary">#</th>
                <th className="px-4 py-3 font-semibold text-secondary">Name</th>
                <th className="px-4 py-3 font-semibold text-secondary">Email</th>
                <th className="px-4 py-3 font-semibold text-secondary">Subject</th>
                <th className="px-4 py-3 font-semibold text-secondary">Status</th>
                <th className="px-4 py-3 font-semibold text-secondary">Date</th>
                <th className="px-4 py-3 font-semibold text-secondary text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-secondary">
                    <div className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Loading...
                    </div>
                  </td>
                </tr>
              ) : filteredContacts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-secondary">
                    No contact messages found
                  </td>
                </tr>
              ) : (
                filteredContacts.map((contact, index) => (
                  <tr
                    key={contact._id}
                    className={`hover:bg-cream-light transition-colors cursor-pointer ${!contact.isRead ? 'font-medium' : ''}`}
                    onClick={() => handleViewContact(contact)}
                  >
                    <td className="px-4 py-3 text-secondary">{index + 1}</td>
                    <td className="px-4 py-3 flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm">
                        {contact.name?.charAt(0) || 'U'}
                      </div>
                      <span>{contact.name}</span>
                    </td>
                    <td className="px-4 py-3 text-secondary">{contact.email}</td>
                    <td className="px-4 py-3 max-w-[150px] truncate">{contact.subject}</td>
                    <td className="px-4 py-3">{getStatusBadge(contact.status)}</td>
                    <td className="px-4 py-3 text-secondary text-sm">
                      {formatDate(contact.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleViewContact(contact)
                          }}
                          className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors"
                          title="View"
                        >
                          <FiEye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            setDeleteId(contact._id)
                            setIsDeleteDialogOpen(true)
                          }}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 transition-colors"
                          title="Delete"
                        >
                          <FiTrash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Contact Modal */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false)
          setSelectedContact(null)
        }}
        title="Contact Message Details"
        size="lg"
      >
        {selectedContact && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary uppercase">Name</label>
                <p className="text-dark font-medium flex items-center gap-2">
                  <FiUser className="text-primary h-4 w-4" />
                  {selectedContact.name}
                </p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary uppercase">Email</label>
                <p className="text-dark flex items-center gap-2">
                  <FiMail className="text-primary h-4 w-4" />
                  <a href={`mailto:${selectedContact.email}`} className="text-primary hover:underline">
                    {selectedContact.email}
                  </a>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary uppercase">Phone</label>
                <p className="text-dark flex items-center gap-2">
                  <FiPhone className="text-primary h-4 w-4" />
                  {selectedContact.phone || 'N/A'}
                </p>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary uppercase">Status</label>
                <div className="flex items-center gap-2">
                  {getStatusBadge(selectedContact.status)}
                  <select
                    value={selectedContact.status}
                    onChange={(e) => {
                      const newStatus = e.target.value
                      handleStatusChange(selectedContact._id, newStatus)
                      setSelectedContact({ ...selectedContact, status: newStatus })
                    }}
                    className="border border-border rounded-lg px-2 py-1 text-sm outline-none focus:border-primary"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <option value="pending">Pending</option>
                    <option value="read">Read</option>
                    <option value="replied">Replied</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-secondary uppercase">Subject</label>
              <p className="text-dark font-medium">{selectedContact.subject}</p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-secondary uppercase">Message</label>
              <div className="bg-cream-light rounded-xl p-4 text-secondary leading-relaxed whitespace-pre-wrap">
                {selectedContact.message}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border">
              <div>
                <label className="text-xs font-semibold text-secondary uppercase">Received</label>
                <p className="text-dark text-sm flex items-center gap-2">
                  <FiCalendar className="text-primary h-4 w-4" />
                  {formatDateTime(selectedContact.createdAt)}
                </p>
              </div>
              {selectedContact.repliedAt && (
                <div>
                  <label className="text-xs font-semibold text-secondary uppercase">Replied At</label>
                  <p className="text-dark text-sm flex items-center gap-2">
                    <FiCheckCircle className="text-green-600 h-4 w-4" />
                    {formatDateTime(selectedContact.repliedAt)}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-4 border-t border-border">
              {/* Reply Button - Opens Reply Modal */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  openReplyModal(selectedContact)
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors text-sm font-medium shadow-sm"
              >
                <FiMail className="h-4 w-4" />
                Reply via Email
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation()
                  if (selectedContact.status !== 'replied') {
                    handleStatusChange(selectedContact._id, 'replied')
                    setSelectedContact({ ...selectedContact, status: 'replied' })
                  }
                  setIsViewModalOpen(false)
                }}
                className="btn-secondary flex items-center gap-2 text-sm"
              >
                <FiCheckCircle className="h-4 w-4" />
                Mark as Replied
              </button>
            </div>

            {/* Email Info Note */}
            <div className="text-xs text-secondary bg-cream-light p-3 rounded-xl">
              <p>📧 Replying will send email from: <span className="font-semibold text-primary">{COMPANY_EMAIL}</span></p>
              <p className="mt-1">💡 The reply will be sent directly to the customer's inbox using our email server.</p>
            </div>
          </div>
        )}
      </Modal>

      {/* Reply Modal */}
      <Modal
        isOpen={isReplyModalOpen}
        onClose={() => {
          setIsReplyModalOpen(false)
          setReplyData({ subject: '', message: '' })
        }}
        title="Reply to Customer"
        size="lg"
      >
        {selectedContact && (
          <form onSubmit={handleReplySubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-dark mb-1">
                To
              </label>
              <input
                type="email"
                value={selectedContact.email || ''}
                disabled
                className="w-full rounded-xl border border-border bg-gray-50 px-4 py-2.5 text-sm text-gray-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-dark mb-1">
                From
              </label>
              <input
                type="email"
                value={COMPANY_EMAIL}
                disabled
                className="w-full rounded-xl border border-border bg-primary/5 px-4 py-2.5 text-sm text-primary font-medium"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-dark mb-1">
                Subject *
              </label>
              <input
                type="text"
                value={replyData.subject}
                onChange={(e) => setReplyData({ ...replyData, subject: e.target.value })}
                placeholder="Re: Original Subject"
                className="w-full rounded-xl border border-border bg-white px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-dark mb-1">
                Reply Message *
              </label>
              <textarea
                value={replyData.message}
                onChange={(e) => setReplyData({ ...replyData, message: e.target.value })}
                rows="6"
                placeholder="Type your reply here..."
                className="w-full rounded-xl border border-border bg-white px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors resize-none"
                required
              />
            </div>

            <div className="bg-cream-light p-3 rounded-xl text-xs text-secondary space-y-1">
              <p>📧 This reply will be sent from: <strong className="text-primary">{COMPANY_EMAIL}</strong></p>
              <p>💡 The customer will receive this reply directly in their inbox.</p>
              <p>📝 The original message will be included in the email.</p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsReplyModalOpen(false)
                  setReplyData({ subject: '', message: '' })
                }}
                className="flex-1 btn-secondary flex items-center justify-center gap-2"
              >
                <FiX className="h-4 w-4" />
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSendingReply}
                className="flex-1 btn-primary flex items-center justify-center gap-2"
              >
                {isSendingReply ? (
                  <>
                    <span className="animate-spin">⏳</span>
                    Sending...
                  </>
                ) : (
                  <>
                    <FiSend className="h-4 w-4" />
                    Send Reply
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false)
          setDeleteId(null)
        }}
        onConfirm={handleDeleteContact}
        title="Delete Contact Message"
        message="Are you sure you want to delete this contact message? This action cannot be undone."
        confirmText="Delete"
        confirmColor="red"
      />

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex justify-center mt-6">
          <div className="flex gap-2">
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              disabled={pagination.page === 1}
              className="px-3 py-1.5 rounded-lg border border-border hover:bg-cream transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="px-3 py-1.5 text-secondary">
              Page {pagination.page} of {pagination.pages}
            </span>
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              disabled={pagination.page === pagination.pages}
              className="px-3 py-1.5 rounded-lg border border-border hover:bg-cream transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Contacts