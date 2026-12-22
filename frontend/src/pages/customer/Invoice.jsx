import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FiDownload, FiPrinter, FiArrowLeft } from 'react-icons/fi'
import invoiceService from '../../services/invoiceService'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import Loader from '../../components/common/Loader'
import toast from 'react-hot-toast'
import { downloadBlobResponse } from '../../utils/downloadFile'

const Invoice = () => {
  const { orderId } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [invoice, setInvoice] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const response = await invoiceService.getInvoiceByOrder(orderId)
        setInvoice(response.data)
      } catch (error) {
        console.error('Error fetching invoice:', error)
        toast.error('Failed to load invoice')
      } finally {
        setIsLoading(false)
      }
    }
    fetchInvoice()
  }, [orderId])

  const handlePrint = () => {
    window.print()
  }

  const handleDownload = async () => {
    try {
      const response = await invoiceService.getInvoicePdf(orderId, true)
      downloadBlobResponse(response, `${invoice?.invoiceNumber || 'invoice'}.pdf`)
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to download invoice')
    }
  }

  if (isLoading) {
    return <Loader />
  }

  if (!invoice) {
    return (
      <div className="container-custom py-16 text-center">
        <p className="text-secondary">Invoice not found</p>
      </div>
    )
  }

  return (
    <div className="container-custom py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-6 no-print">
        <button onClick={() => navigate(-1)} className="btn-outline flex items-center">
          <FiArrowLeft className="mr-2" />
          Back
        </button>
        <div className="flex space-x-2">
          <button onClick={handleDownload} className="btn-outline flex items-center">
            <FiDownload className="mr-2" />
            Download
          </button>
          <button onClick={handlePrint} className="btn-primary flex items-center">
            <FiPrinter className="mr-2" />
            Print
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-soft border border-border p-8">
        {/* Invoice Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-2xl">O</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-dark">OpenWholesale</h1>
                <p className="text-sm text-secondary">Wholesale. Grow Together.</p>
              </div>
            </div>
            <p className="text-sm text-secondary mt-2">
              Store address not configured
            </p>
            <p className="text-sm text-secondary">GSTIN: Not configured</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold">INVOICE</p>
            <p className="text-sm text-secondary">Invoice #: {invoice.invoiceNumber}</p>
            <p className="text-sm text-secondary">Date: {formatDate(invoice.invoiceDate)}</p>
          </div>
        </div>

        {/* Customer Details */}
        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-sm font-semibold mb-2">Bill To:</h3>
            <p className="text-sm font-medium">{invoice.customer?.name}</p>
            <p className="text-sm text-secondary">{invoice.customer?.email}</p>
            <p className="text-sm text-secondary">{invoice.customer?.phone}</p>
          </div>
          <div className="text-right">
            <h3 className="text-sm font-semibold mb-2">Order Details:</h3>
            <p className="text-sm">Order #: {invoice.order?.orderNumber}</p>
          </div>
        </div>

        {invoice.couponCode && (
          <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3">
            <p className="text-sm font-semibold text-green-800">Coupon {invoice.couponCode} applied to this order</p>
            <p className="mt-0.5 text-xs text-green-700">The coupon offer is included in the order discount shown below.</p>
          </div>
        )}

        {/* Items Table */}
        <table className="w-full mb-8">
          <thead>
            <tr className="bg-cream text-left text-sm">
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3 text-center">Quantity</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3 text-right">Offer</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, index) => (
              <tr key={index} className="border-b border-border">
                <td className="px-4 py-3">
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-secondary">{item.brand}</p>
                </td>
                <td className="px-4 py-3 text-center text-sm">
                  {item.quantity} {item.unit}
                </td>
                <td className="px-4 py-3 text-right text-sm">
                  {formatCurrency(item.price)}
                </td>
                <td className="px-4 py-3 text-right text-sm">
                  {item.discount > 0 ? `${item.discount}%` : invoice.couponCode ? 'Coupon' : '-'}
                </td>
                <td className="px-4 py-3 text-right text-sm font-medium">
                  {formatCurrency(item.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end mb-8">
          <div className="w-64 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-secondary">Subtotal</span>
              <span>{formatCurrency(invoice.subtotal)}</span>
            </div>
            {invoice.discount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-secondary">{invoice.couponCode ? `Coupon ${invoice.couponCode}` : 'Discount'}</span>
                <span className="text-green-600">-{formatCurrency(invoice.discount)}</span>
              </div>
            )}
            <div className="rounded-lg bg-green-50 px-3 py-2 text-xs font-medium text-green-700">All taxes included in product prices</div>
            <div className="flex justify-between text-sm">
              <span className="text-secondary">Delivery Charge</span>
              <span>{invoice.deliveryCharge > 0 ? formatCurrency(invoice.deliveryCharge) : 'FREE'}</span>
            </div>
            <div className="flex justify-between font-bold text-lg pt-2 border-t border-border">
              <span>Total</span>
              <span>{formatCurrency(invoice.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Payment Details */}
        <div className="border-t border-border pt-4">
          <h3 className="text-sm font-semibold mb-2">Payment Details:</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-secondary">Paid Amount: <span className="font-medium text-green-600">{formatCurrency(invoice.paidAmount)}</span></p>
            </div>
            <div>
              <p className="text-secondary">Remaining: <span className="font-medium text-red-600">{formatCurrency(invoice.remainingAmount)}</span></p>
            </div>
            <div>
              <p className="text-secondary">Status: <span className="font-medium capitalize">{invoice.paymentStatus}</span></p>
            </div>
            {invoice.dueDate && (
              <div>
                <p className="text-secondary">Due Date: <span className="font-medium">{formatDate(invoice.dueDate)}</span></p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 pt-8 border-t border-border">
          <p className="text-sm text-secondary">
            Thank you for shopping with OpenWholesale!
          </p>
        </div>
      </div>
    </div>
  )
}

export default Invoice
