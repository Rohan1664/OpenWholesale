import { useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  FiCheck, 
  FiSmartphone, 
  FiArrowLeft,
  FiCreditCard,
  FiAlertCircle,
  FiInfo,
  FiFileText,
  FiShare2,
  FiDownload,
  FiPrinter
} from 'react-icons/fi'
import orderService from '../../services/orderService'
import paymentService from '../../services/paymentService'
import { formatCurrency } from '../../utils/formatCurrency'
import Loader from '../../components/common/Loader'
import toast from 'react-hot-toast'

const PaymentCollection = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [cashAmount, setCashAmount] = useState('')
  const [upiAmount, setUpiAmount] = useState('')
  const [upiReference, setUpiReference] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash') // 'cash', 'upi', 'mixed'
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [paymentCompleted, setPaymentCompleted] = useState(false)
  const [paymentSettings, setPaymentSettings] = useState(null)

  useEffect(() => {
    Promise.all([
      orderService.getOrderById(id),
      paymentService.getPaymentSettings().catch(() => null),
    ])
      .then(([orderResponse, settingsResponse]) => {
        setOrder(orderResponse.data)
        setPaymentSettings(settingsResponse?.data || null)
        // Order-level payment method is intentionally ignored. The delivery
        // partner selects the actual collection method when recording payment.
        setPaymentMethod('cash')
      })
      .catch((error) => toast.error(error.response?.data?.message || 'Unable to load order'))
      .finally(() => setIsLoading(false))
  }, [id])

  const totalToCollect = useMemo(() =>
    (Number(cashAmount) || 0) + (Number(upiAmount) || 0), [cashAmount, upiAmount])

  const remainingAfterPayment = order ? Math.max(0, Number(order.remainingAmount) - totalToCollect) : 0
  const isFullyPaid = remainingAfterPayment === 0 && totalToCollect > 0

  const handlePaymentMethodSelect = (method) => {
    setPaymentMethod(method)
    if (method === 'cash') {
      setCashAmount(order?.remainingAmount || '')
      setUpiAmount('')
      setUpiReference('')
    } else if (method === 'upi') {
      setCashAmount('')
      setUpiAmount(order?.remainingAmount || '')
    } else if (method === 'mixed') {
      setCashAmount('')
      setUpiAmount('')
    }
  }

  const handleSubmitPayment = async () => {
    if (!order) return
    if (totalToCollect <= 0) return toast.error('Please enter payment amount')
    if (totalToCollect > order.remainingAmount) return toast.error('Payment amount cannot exceed the remaining balance')
    
    // Validate UPI reference if UPI payment is included
    if (Number(upiAmount) > 0 && !upiReference.trim()) {
      return toast.error('Please enter UPI reference number')
    }

    setIsSubmitting(true)
    try {
      // Record cash payment if any
      if (Number(cashAmount) > 0) {
        await paymentService.recordPayment({ 
          orderId: id, 
          amount: Number(cashAmount), 
          paymentMethod: 'cash', 
          notes: 'Delivery payment - Cash' 
        })
      }
      
      // Record UPI payment if any
      if (Number(upiAmount) > 0) {
        await paymentService.recordPayment({ 
          orderId: id, 
          amount: Number(upiAmount), 
          paymentMethod: 'upi', 
          upiReference: upiReference.trim(),
          notes: 'Delivery payment - UPI' 
        })
      }
      
      toast.success('Payment recorded successfully')
      setPaymentCompleted(true)
      
      // Update order with new payment status
      const updatedOrder = await orderService.getOrderById(id)
      setOrder(updatedOrder.data)
      
      // Navigate to order details after short delay
      setTimeout(() => {
        navigate(`/delivery/orders/${id}`)
      }, 2000)
      
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to record payment')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGenerateInvoice = () => {
    navigate(`/delivery/invoice/${id}`)
  }

  const handleShareInvoice = () => {
    // Share invoice functionality
    toast.success('Invoice share link copied')
  }

  const handleDownloadInvoice = () => {
    toast.success('Invoice downloading...')
  }

  if (isLoading) return <Loader />
  if (!order) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <FiAlertCircle className="h-16 w-16 text-gray-300 mb-4" />
      <p className="text-gray-500 font-medium">Order not found</p>
      <button onClick={() => navigate('/delivery/orders')} className="mt-4 text-primary hover:underline">
        Back to Orders
      </button>
    </div>
  )

  // If payment is already completed
  if (paymentCompleted || order.paymentStatus === 'paid' || order.remainingAmount <= 0) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl shadow-soft p-8 border border-border text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FiCheck className="h-10 w-10 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Payment Completed</h2>
          <p className="text-gray-500 mb-6">Order #{order.orderNumber} has been fully paid</p>
          
          <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
            <div className="flex justify-between py-2 border-b border-gray-200">
              <span className="text-gray-500">Order Amount</span>
              <span className="font-semibold">{formatCurrency(order.totalAmount)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-200">
              <span className="text-gray-500">Paid</span>
              <span className="font-semibold text-green-600">{formatCurrency(order.paidAmount)}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-gray-500">Remaining</span>
              <span className="font-semibold text-green-600">₹0</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button 
              onClick={handleGenerateInvoice}
              className="btn-primary flex items-center justify-center gap-2"
            >
              <FiFileText className="h-4 w-4" />
              Generate Invoice
            </button>
            <button 
              onClick={handleShareInvoice}
              className="btn-secondary flex items-center justify-center gap-2"
            >
              <FiShare2 className="h-4 w-4" />
              Share Invoice
            </button>
            <button 
              onClick={handleDownloadInvoice}
              className="btn-secondary flex items-center justify-center gap-2"
            >
              <FiDownload className="h-4 w-4" />
              Download
            </button>
          </div>
          
          <button 
            onClick={() => navigate('/delivery/dashboard')}
            className="mt-6 text-primary hover:underline"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto pb-20">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(`/delivery/orders/${id}`)} className="p-2 hover:bg-gray-100 rounded-lg">
          <FiArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h2 className="text-2xl font-bold">Payment Collection</h2>
          <p className="text-sm text-secondary">Order #{order.orderNumber}</p>
        </div>
      </div>

      {/* Order Summary */}
      <div className="bg-white rounded-xl shadow-soft p-6 border border-border mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-secondary">Order Number</p>
            <p className="font-semibold">{order.orderNumber}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-secondary">Order Total</p>
            <p className="text-2xl font-bold text-primary">{formatCurrency(order.totalAmount)}</p>
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-4 text-center border-t border-border pt-4">
          <div>
            <p className="text-sm text-secondary">Paid</p>
            <p className="font-semibold text-green-600">{formatCurrency(order.paidAmount)}</p>
          </div>
          <div>
            <p className="text-sm text-secondary">Remaining</p>
            <p className="font-semibold text-red-600">{formatCurrency(order.remainingAmount)}</p>
          </div>
          <div>
            <p className="text-sm text-secondary">Status</p>
            <p className={`font-semibold uppercase ${order.paymentStatus === 'paid' ? 'text-green-600' : 'text-orange-600'}`}>
              {order.paymentStatus || 'Pending'}
            </p>
          </div>
        </div>
      </div>

      {/* Payment Method Selection */}
      <div className="bg-white rounded-xl shadow-soft p-6 border border-border mb-6">
        <h3 className="font-semibold mb-3">Select Payment Method</h3>
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={() => handlePaymentMethodSelect('cash')}
            className={`p-4 rounded-lg border-2 text-center transition-all ${
              paymentMethod === 'cash' 
                ? 'border-primary bg-primary/5' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <span className={`mx-auto mb-1 block text-2xl font-bold ${paymentMethod === 'cash' ? 'text-primary' : 'text-gray-400'}`}>₹</span>
            <p className={`text-sm font-medium ${paymentMethod === 'cash' ? 'text-primary' : 'text-gray-600'}`}>Cash</p>
          </button>
          <button
            onClick={() => handlePaymentMethodSelect('upi')}
            className={`p-4 rounded-lg border-2 text-center transition-all ${
              paymentMethod === 'upi' 
                ? 'border-primary bg-primary/5' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <FiSmartphone className={`h-6 w-6 mx-auto mb-1 ${paymentMethod === 'upi' ? 'text-primary' : 'text-gray-400'}`} />
            <p className={`text-sm font-medium ${paymentMethod === 'upi' ? 'text-primary' : 'text-gray-600'}`}>UPI</p>
          </button>
          <button
            onClick={() => handlePaymentMethodSelect('mixed')}
            className={`p-4 rounded-lg border-2 text-center transition-all ${
              paymentMethod === 'mixed' 
                ? 'border-primary bg-primary/5' 
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <FiCreditCard className={`h-6 w-6 mx-auto mb-1 ${paymentMethod === 'mixed' ? 'text-primary' : 'text-gray-400'}`} />
            <p className={`text-sm font-medium ${paymentMethod === 'mixed' ? 'text-primary' : 'text-gray-600'}`}>Cash + UPI</p>
          </button>
        </div>
      </div>

      {/* Payment Input */}
      <div className="bg-white rounded-xl shadow-soft p-6 border border-border mb-6 space-y-4">
        {(paymentMethod === 'cash' || paymentMethod === 'mixed') && (
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">
              <span className="mr-2 inline font-bold text-green-600">₹</span>
              Cash Amount
            </label>
            <input 
              type="number" 
              value={cashAmount} 
              onChange={e => setCashAmount(e.target.value)} 
              className="input-field" 
              min="0" 
              max={order.remainingAmount} 
              step="0.01"
              placeholder="Enter cash amount"
            />
          </div>
        )}

        {(paymentMethod === 'upi' || paymentMethod === 'mixed') && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">
                <FiSmartphone className="inline mr-2 text-blue-600" />
                UPI Amount
              </label>
              <input 
                type="number" 
                value={upiAmount} 
                onChange={e => setUpiAmount(e.target.value)} 
                className="input-field" 
                min="0" 
                max={order.remainingAmount} 
                step="0.01"
                placeholder="Enter UPI amount"
              />
            </div>
            {Number(upiAmount) > 0 && (
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-700">
                  UPI Reference Number
                </label>
                <input 
                  value={upiReference} 
                  onChange={e => setUpiReference(e.target.value)} 
                  className="input-field"
                  placeholder="Enter UPI transaction reference"
                />
                <p className="text-xs text-secondary mt-1">
                  <FiInfo className="inline mr-1" />
                  Enter the UPI transaction reference from your payment app
                </p>
              </div>
            )}
          </>
        )}

        {/* UPI QR Code Display */}
        {(paymentMethod === 'upi' || (paymentMethod === 'mixed' && Number(upiAmount) > 0)) && (
          <div className="rounded-lg border border-border bg-cream-light p-4 text-center">
            <p className="mb-2 text-sm font-medium">Scan to Pay</p>
            {paymentSettings?.qrCode?.url ? (
              <img
                src={paymentSettings.qrCode.url}
                alt="UPI QR Code"
                className="mx-auto h-48 w-48 rounded-lg border border-border bg-white object-contain p-2"
              />
            ) : (
              <div className="mx-auto flex h-48 w-48 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-white">
                <div className="text-center">
                  <FiSmartphone className="mx-auto mb-2 h-12 w-12 text-gray-400" />
                  <p className="text-xs text-gray-500">UPI QR not configured</p>
                  <p className="text-xs text-gray-400">Add it from Admin Settings</p>
                </div>
              </div>
            )}
            <p className="mt-2 text-sm font-semibold">{formatCurrency(Number(upiAmount) || order.remainingAmount)}</p>
            <p className="mt-1 break-all text-sm text-secondary">UPI ID: <b className="text-dark">{paymentSettings?.upiId || 'Not configured'}</b></p>
          </div>
        )}

        {/* Payment Summary */}
        <div className="border-t border-border pt-4 mt-4">
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Total Payment</span>
              <span className="font-semibold">{formatCurrency(totalToCollect)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Remaining Balance</span>
              <span className={`font-semibold ${remainingAfterPayment > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {formatCurrency(remainingAfterPayment)}
              </span>
            </div>
            {isFullyPaid && (
              <div className="bg-green-50 text-green-700 rounded-lg p-2 text-sm flex items-center gap-2">
                <FiCheck className="h-4 w-4" />
                Order will be fully paid
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <button 
        onClick={handleSubmitPayment} 
        disabled={isSubmitting || !order || order.remainingAmount <= 0 || totalToCollect <= 0}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        {isSubmitting ? (
          <>
            <Loader size="small" />
            Processing...
          </>
        ) : (
          <>
            <FiCheck className="inline-block" />
            {isFullyPaid ? 'Confirm Full Payment' : 'Confirm Payment'}
          </>
        )}
      </button>

      {/* Cancel Button */}
      <button 
        onClick={() => navigate(`/delivery/orders/${id}`)}
        className="w-full mt-3 text-secondary hover:text-gray-700 text-sm font-medium"
      >
        Cancel
      </button>
    </div>
  )
}

export default PaymentCollection