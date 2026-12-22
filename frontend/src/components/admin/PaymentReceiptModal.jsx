import { useEffect, useState } from 'react'
import { FiPrinter } from 'react-icons/fi'
import toast from 'react-hot-toast'
import AdminEntityModal from './AdminEntityModal'
import paymentService from '../../services/paymentService'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import logo from '../../assets/icons/logo2.png'

const numberWords = (value) => {
  const n = Math.round(Number(value || 0))
  if (!n) return 'Zero Rupees Only'
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const two = (num) => num < 20 ? ones[num] : `${tens[Math.floor(num / 10)]}${num % 10 ? ` ${ones[num % 10]}` : ''}`
  const three = (num) => `${num >= 100 ? `${ones[Math.floor(num / 100)]} Hundred ` : ''}${two(num % 100)}`.trim()
  let rest = n
  const parts = []
  const crore = Math.floor(rest / 10000000); rest %= 10000000
  const lakh = Math.floor(rest / 100000); rest %= 100000
  const thousand = Math.floor(rest / 1000); rest %= 1000
  if (crore) parts.push(`${three(crore)} Crore`)
  if (lakh) parts.push(`${three(lakh)} Lakh`)
  if (thousand) parts.push(`${three(thousand)} Thousand`)
  if (rest) parts.push(three(rest))
  return `${parts.join(' ')} Rupees Only`
}

const PaymentReceiptModal = ({ isOpen, onClose, payment: initialPayment }) => {
  const [payment, setPayment] = useState(initialPayment || null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    if (!initialPayment?._id) {
      setPayment(null)
      return
    }
    setLoading(true)
    paymentService.getPaymentById(initialPayment._id)
      .then((response) => setPayment(response.data))
      .catch((error) => toast.error(error?.response?.data?.message || 'Unable to load payment receipt'))
      .finally(() => setLoading(false))
  }, [isOpen, initialPayment?._id])

  if (!isOpen) return null
  const customer = payment?.customer || {}
  const order = payment?.order || {}
  const receiptNumber = payment?.receiptNumber || payment?._id?.slice(-8)?.toUpperCase() || '—'
  const isCredit = payment?.paymentType === 'credit'
  const isRefund = payment?.paymentType === 'refund' || payment?.ledgerSide === 'debit' || Number(payment?.amount || 0) < 0
  const displayAmount = Math.abs(Number(payment?.amount || 0))
  const receiptTitle = isRefund ? 'REFUND RECEIPT' : isCredit ? 'CREDIT RECEIPT' : 'RECEIPT'

  const printReceipt = () => {
    const content = document.getElementById('admin-payment-receipt')?.outerHTML
    if (!content) return
    const popup = window.open('', '_blank', 'width=900,height=1000')
    if (!popup) return
    popup.document.write(`<html><head><title>${receiptNumber}</title><style>body{font-family:Arial,sans-serif;background:#fff;padding:24px}.receipt{max-width:760px;margin:auto}.box{border:1px solid #cbd5e1;border-radius:8px;padding:14px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.blue{background:#eaf2ff}.table{width:100%;border-collapse:collapse}.table th,.table td{border:1px solid #94a3b8;padding:8px}.table th{background:#2f80d9;color:#fff}</style></head><body>${content}</body></html>`)
    popup.document.close()
    popup.focus()
    popup.print()
  }

  return (
    <AdminEntityModal isOpen={isOpen} onClose={onClose} title="Payment Receipt" size="xl" panelClassName="h-[90vh]">
      {loading || !payment ? <div className="flex h-full min-h-96 items-center justify-center text-secondary">Loading receipt...</div> : (
        <div>
          <div className="mb-3 flex justify-end"><button onClick={printReceipt} className="btn-outline flex items-center gap-2"><FiPrinter /> Print / Save PDF</button></div>
          <div id="admin-payment-receipt" className="receipt mx-auto max-w-[760px] border border-gray-200 bg-white p-6 text-[11px] shadow-sm">
            <header className="flex items-start justify-between gap-6">
              <div><img src={logo} alt="OpenWholesale" className="h-14 max-w-44 object-contain object-left" /><p className="mt-1 text-[10px] text-gray-500">Wholesale Distribution</p></div>
              <div className="text-right"><h2 className="text-2xl font-bold text-blue-600">{receiptTitle}</h2><p className="mt-2">Receipt No: <b>{receiptNumber}</b></p><p>Receipt Date: {formatDate(payment.collectionDate || payment.createdAt)}</p></div>
            </header>

            <div className="grid mt-5 gap-4 sm:grid-cols-2">
              <section className="box min-h-28 rounded-lg border border-slate-300 p-3">
                <h3 className="mb-3 text-xs font-bold">CLIENT DETAILS</h3>
                <p className="font-bold">{customer.shopName || customer.ownerName || customer.name || '—'}</p>
                <p>{customer.ownerName && customer.ownerName !== customer.shopName ? customer.ownerName : ''}</p>
                <p>{customer.phone || '—'}</p>
                <p>{customer.email || '—'}</p>
              </section>
              <section className="box min-h-28 rounded-lg border border-slate-300 p-3">
                <h3 className="mb-3 text-xs font-bold">REFERENCE</h3>
                <p><b>Reference Type:</b> {isCredit ? 'Opening Credit Payment' : isRefund ? 'Return Refund / Debit' : 'Order Payment'}</p>
                {!isCredit && <><p><b>Customer Order No.:</b> {order.orderNumber || '—'}</p><p><b>Customer Order Date:</b> {formatDate(order.createdAt)}</p></>}
                <p><b>Payment Method:</b> {String(payment.paymentMethod || '').replaceAll('_', ' ').toUpperCase()}</p>
                {(payment.upiReference || payment.transactionId) && <p><b>Reference:</b> {payment.upiReference || payment.transactionId}</p>}
                <p><b>Payment Made By:</b> {payment.createdBy?.name || payment.collectedBy?.name || '—'}{(payment.createdBy?.role || payment.collectedBy?.role) ? ` (${String((payment.createdBy?.role || payment.collectedBy?.role) === 'delivery' ? 'Partner' : (payment.createdBy?.role || payment.collectedBy?.role)).replaceAll('_', ' ')})` : ''}</p>
              </section>
            </div>

            <div className="blue mt-4 border-l-4 border-blue-500 bg-blue-50 px-3 py-3"><b>Subject:</b> {isCredit ? 'Payment against opening credit' : isRefund ? `Refund against returned products for order ${order.orderNumber || ''}` : `Receipt against order ${order.orderNumber || ''}`}</div>

            <table className="table mt-4 w-full border-collapse">
              <thead><tr className="bg-blue-600 text-white"><th className="border border-slate-300 p-2 text-center">#</th><th className="border border-slate-300 p-2">Item / Description</th><th className="border border-slate-300 p-2 text-right">Amount</th></tr></thead>
              <tbody>
                <tr><td className="border border-slate-300 p-2 text-center">1</td><td className="border border-slate-300 p-2">{isCredit ? 'Opening Credit Payment' : isRefund ? `Refund / Debit for Order ${order.orderNumber || '—'}` : `Payment against Order ${order.orderNumber || '—'}`}</td><td className="border border-slate-300 p-2 text-right">{formatCurrency(displayAmount)}</td></tr>
                <tr><td colSpan="2" className="border border-slate-300 p-2 text-right font-bold">{isRefund ? 'Refund Total' : 'Total'}</td><td className="border border-slate-300 p-2 text-right font-bold">{formatCurrency(displayAmount)}</td></tr>
              </tbody>
            </table>

            <div className="mt-2 border border-slate-300 p-2"><b>Amount in words:</b> {numberWords(displayAmount)}</div>

            <table className="mt-4 w-full border-collapse">
              <tbody>
                {isCredit ? <>
                  <tr><td className="border border-slate-300 p-2">Opening Credit</td><td className="border border-slate-300 p-2 text-right">{formatCurrency(customer.openingCredit || 0)}</td></tr>
                  <tr><td className="border border-slate-300 p-2">Current Credits</td><td className="border border-slate-300 p-2 text-right">{formatCurrency(customer.outstandingBalance || 0)}</td></tr>
                  <tr className="bg-blue-50 font-bold"><td className="border border-slate-300 p-2">Credit Limit</td><td className="border border-slate-300 p-2 text-right">{Number(customer.creditLimit || 0) <= 0 ? '∞ Unlimited' : formatCurrency(customer.creditLimit)}</td></tr>
                </> : <>
                  <tr><td className="border border-slate-300 p-2">Order Total</td><td className="border border-slate-300 p-2 text-right">{formatCurrency(order.totalAmount || 0)}</td></tr>
                  <tr><td className="border border-slate-300 p-2">Total Paid After {isRefund ? 'Refund' : 'Receipt'}</td><td className="border border-slate-300 p-2 text-right">{formatCurrency(order.paidAmount || 0)}</td></tr>
                  <tr className="bg-blue-50 font-bold"><td className="border border-slate-300 p-2">Balance</td><td className="border border-slate-300 p-2 text-right">{formatCurrency(order.remainingAmount || 0)}</td></tr>
                </>}
              </tbody>
            </table>

            <section className="mt-4 border border-slate-300">
              <h3 className="bg-blue-50 px-3 py-2 font-bold">Customer Notes</h3>
              <div className="min-h-20 p-3"><p>{payment.notes || (isCredit ? 'Payment received against opening credit.' : isRefund ? 'Refund paid for returned products.' : 'Payment received against the referenced customer order.')}</p></div>
            </section>

            <footer className="mt-5">
              <p>Thanking you,</p><p>Yours faithfully,</p><p className="font-bold">M/s OpenWholesale</p>
              <p className="mt-8">Authorised Signature</p>
            </footer>
          </div>
        </div>
      )}
    </AdminEntityModal>
  )
}

export default PaymentReceiptModal
