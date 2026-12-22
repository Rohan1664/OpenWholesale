import { useEffect, useRef, useState } from 'react'
import { FiCheckCircle, FiLoader, FiXCircle } from 'react-icons/fi'
import userService from '../../services/userService'

export const emptyRefundPreference = () => ({
  preferredMethod: 'cash',
  upiId: '',
  accountHolderName: '',
  bankName: '',
  accountNumber: '',
  ifscCode: '',
  branchName: '',
})

export const normalizeRefundPreference = (value = {}) => ({
  ...emptyRefundPreference(),
  ...value,
  preferredMethod: ['cash', 'upi', 'bank_transfer'].includes(value?.preferredMethod)
    ? value.preferredMethod
    : 'cash',
})

const RefundPreferenceFields = ({ value, onChange, disabled = false, showCashNote = true }) => {
  const preference = normalizeRefundPreference(value)
  const [ifscState, setIfscState] = useState({ status: 'idle', message: '' })
  const lastValidated = useRef('')

  const setField = (key, nextValue) => onChange?.({ ...preference, [key]: nextValue })

  useEffect(() => {
    const ifsc = String(preference.ifscCode || '').replace(/\s+/g, '').toUpperCase()
    if (preference.preferredMethod !== 'bank_transfer' || !ifsc) {
      setIfscState({ status: 'idle', message: '' })
      return
    }
    if (ifsc.length !== 11) {
      setIfscState({ status: 'idle', message: 'IFSC must be 11 characters' })
      return
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
      setIfscState({ status: 'error', message: 'Invalid IFSC format' })
      return
    }
    if (lastValidated.current === ifsc && preference.bankName && preference.branchName) {
      setIfscState({ status: 'success', message: 'IFSC verified' })
      return
    }

    let active = true
    const timer = setTimeout(async () => {
      setIfscState({ status: 'loading', message: 'Validating IFSC…' })
      try {
        const response = await userService.lookupIfsc(ifsc)
        if (!active) return
        const details = response?.data || {}
        lastValidated.current = ifsc
        onChange?.({
          ...preference,
          ifscCode: details.ifsc || ifsc,
          bankName: details.bankName || '',
          branchName: details.branchName || '',
        })
        setIfscState({ status: 'success', message: 'IFSC verified' })
      } catch (error) {
        if (!active) return
        onChange?.({ ...preference, ifscCode: ifsc, bankName: '', branchName: '' })
        setIfscState({ status: 'error', message: error?.response?.data?.message || 'IFSC not found' })
      }
    }, 350)

    return () => {
      active = false
      clearTimeout(timer)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preference.preferredMethod, preference.ifscCode])

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Refund Payment Method</span>
        <select
          className="input-field disabled:bg-gray-50"
          value={preference.preferredMethod}
          disabled={disabled}
          onChange={(event) => setField('preferredMethod', event.target.value)}
        >
          <option value="cash">Cash</option>
          <option value="upi">UPI</option>
          <option value="bank_transfer">Bank Transfer</option>
        </select>
      </label>

      {preference.preferredMethod === 'cash' && showCashNote && (
        <div className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-secondary">
          Cash refund does not require bank or UPI details.
        </div>
      )}

      {preference.preferredMethod === 'upi' && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">UPI ID *</span>
          <input
            className="input-field disabled:bg-gray-50"
            value={preference.upiId}
            disabled={disabled}
            onChange={(event) => setField('upiId', event.target.value.trim())}
            placeholder="name@bank"
          />
        </label>
      )}

      {preference.preferredMethod === 'bank_transfer' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <label className="block md:col-span-2">
            <span className="mb-1 block text-sm font-medium">Account Holder Name *</span>
            <input
              className="input-field disabled:bg-gray-50"
              value={preference.accountHolderName}
              disabled={disabled}
              onChange={(event) => setField('accountHolderName', event.target.value)}
              placeholder="Name as per bank account"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Account Number *</span>
            <input
              className="input-field disabled:bg-gray-50"
              value={preference.accountNumber}
              disabled={disabled}
              inputMode="numeric"
              onChange={(event) => setField('accountNumber', event.target.value.replace(/\s+/g, ''))}
              placeholder="Bank account number"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">IFSC Code *</span>
            <input
              className="input-field disabled:bg-gray-50"
              value={preference.ifscCode}
              disabled={disabled}
              maxLength={11}
              onChange={(event) => {
                lastValidated.current = ''
                onChange?.({
                  ...preference,
                  ifscCode: event.target.value.replace(/\s+/g, '').toUpperCase(),
                  bankName: '',
                  branchName: '',
                })
              }}
              placeholder="ABCD0123456"
            />
            {!disabled && ifscState.message && (
              <span className={`mt-1 flex items-center gap-1 text-xs ${ifscState.status === 'error' ? 'text-red-600' : ifscState.status === 'success' ? 'text-green-600' : 'text-secondary'}`}>
                {ifscState.status === 'loading' && <FiLoader className="animate-spin" />}
                {ifscState.status === 'success' && <FiCheckCircle />}
                {ifscState.status === 'error' && <FiXCircle />}
                {ifscState.message}
              </span>
            )}
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Bank</span>
            <input className="input-field bg-gray-50" value={preference.bankName} readOnly placeholder="Auto-filled from IFSC" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Branch</span>
            <input className="input-field bg-gray-50" value={preference.branchName} readOnly placeholder="Auto-filled from IFSC" />
          </label>
        </div>
      )}
    </div>
  )
}

export default RefundPreferenceFields
