import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import {
  FiArrowLeft,
  FiKey,
  FiLock,
  FiMail,
  FiEye,
  FiEyeOff,
} from 'react-icons/fi'
import authService from '../../services/authService'
import toast from 'react-hot-toast'
import logo from '../../assets/icons/icon.png'
import { useLoginModal } from '../../context/LoginModalContext'

const ForgotPassword = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { openLogin } = useLoginModal()

  const user = useSelector((state) => state.auth?.user)

  const staffMode =
    location.pathname.startsWith('/admin/') ||
    location.pathname.startsWith('/delivery/')

  const dashboardPath =
    user?.role === 'delivery'
      ? '/delivery/dashboard'
      : '/admin/dashboard'

  const [identifier, setIdentifier] = useState('')
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [step, setStep] = useState('request')
  const [loading, setLoading] = useState(false)
  const [devOtp, setDevOtp] = useState('')

  // Password visibility
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    if (staffMode && user?.email) {
      setIdentifier(user.email)
    }
  }, [staffMode, user?.email])

  const sendOtp = async (event) => {
    event?.preventDefault()

    const value = identifier.trim()

    if (!value) {
      toast.error('Enter your email or mobile number')
      return
    }

    setLoading(true)

    try {
      const response = await authService.sendResetOtp(value)

      setStep('verify')
      setDevOtp(response?.otp || '')

      toast.success(
        response?.message || 'OTP sent successfully'
      )
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
        'Unable to send OTP'
      )
    } finally {
      setLoading(false)
    }
  }

  const resetWithOtp = async (event) => {
    event.preventDefault()

    if (!/^\d{6}$/.test(otp.trim())) {
      toast.error('Enter the 6-digit OTP')
      return
    }

    if (password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }

    if (password !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }

    setLoading(true)

    try {
      await authService.resetPasswordWithOtp({
        identifier: identifier.trim(),
        otp: otp.trim(),
        password,
      })

      toast.success('Password updated successfully')

      if (staffMode) {
        navigate(dashboardPath, { replace: true })
      } else {
        navigate('/', { replace: true })
        openLogin({ returnTo: '/' })
      }
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
        'Unable to reset password'
      )
    } finally {
      setLoading(false)
    }
  }

  const body = (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-7">

      {/* Header */}
      <div className="mb-6">

        {!staffMode && (
          <div className="mx-auto mb-4 flex h-14 w-36 items-center justify-center">
            <img
              src={logo}
              alt="OpenWholesale Logo"
              className="h-full w-full object-contain"
            />
          </div>
        )}

        <div className={staffMode ? '' : 'text-center'}>
          <h1 className="text-2xl font-bold text-dark">
            {staffMode
              ? 'Reset Password'
              : 'Forgot Password'}
          </h1>

          <p className="mt-1 text-sm text-secondary">
            OTP will be sent to the registered email for this account.
          </p>
        </div>
      </div>

      {/* Request OTP */}
      {step === 'request' ? (
        <form
          onSubmit={sendOtp}
          className="space-y-4"
        >
          <label className="block">
            <span className="mb-1 block text-sm font-medium">
              Email or Mobile Number
            </span>

            <div className="relative">
              <FiMail
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />

              <input
                value={identifier}
                onChange={(event) =>
                  setIdentifier(event.target.value)
                }
                className="input-field pl-10"
                placeholder="Email or mobile number"
                autoComplete="username"
              />
            </div>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex w-full items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FiKey />

            {loading
              ? 'Sending OTP...'
              : 'Send OTP'}
          </button>
        </form>
      ) : (
        /* Verify OTP & Reset Password */
        <form
          onSubmit={resetWithOtp}
          className="space-y-4"
        >

          {/* OTP Information */}
          <div className="rounded-xl border border-border bg-cream-light px-4 py-3 text-sm">
            <p className="font-medium">
              OTP sent for
            </p>

            <p className="break-all text-secondary">
              {identifier}
            </p>
          </div>

          {/* OTP */}
          <label className="block">
            <span className="mb-1 block text-sm font-medium">
              6-digit OTP
            </span>

            <div className="relative">
              <FiKey
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />

              <input
                value={otp}
                onChange={(event) =>
                  setOtp(
                    event.target.value
                      .replace(/\D/g, '')
                      .slice(0, 6)
                  )
                }
                inputMode="numeric"
                autoComplete="one-time-code"
                className="input-field pl-10"
                placeholder="Enter OTP"
              />
            </div>
          </label>

          {/* New Password */}
          <label className="block">
            <span className="mb-1 block text-sm font-medium">
              New Password
            </span>

            <div className="relative">
              <FiLock
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />

              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                className="input-field pl-10 pr-10"
                autoComplete="new-password"
                placeholder="Minimum 6 characters"
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword((prev) => !prev)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                aria-label={
                  showPassword
                    ? 'Hide password'
                    : 'Show password'
                }
                title={
                  showPassword
                    ? 'Hide password'
                    : 'Show password'
                }
              >
                {showPassword ? (
                  <FiEyeOff size={18} />
                ) : (
                  <FiEye size={18} />
                )}
              </button>
            </div>
          </label>

          {/* Confirm Password */}
          <label className="block">
            <span className="mb-1 block text-sm font-medium">
              Confirm Password
            </span>

            <div className="relative">
              <FiLock
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />

              <input
                type={
                  showConfirmPassword
                    ? 'text'
                    : 'password'
                }
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                className="input-field pl-10 pr-10"
                autoComplete="new-password"
                placeholder="Re-enter new password"
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(
                    (prev) => !prev
                  )
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                aria-label={
                  showConfirmPassword
                    ? 'Hide confirm password'
                    : 'Show confirm password'
                }
                title={
                  showConfirmPassword
                    ? 'Hide confirm password'
                    : 'Show confirm password'
                }
              >
                {showConfirmPassword ? (
                  <FiEyeOff size={18} />
                ) : (
                  <FiEye size={18} />
                )}
              </button>
            </div>
          </label>

          {/* Reset Button */}
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? 'Updating Password...'
              : 'Verify OTP & Reset Password'}
          </button>

          {/* Resend OTP */}
          <button
            type="button"
            disabled={loading}
            onClick={sendOtp}
            className="btn-outline w-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            Resend OTP
          </button>
        </form>
      )}

      {/* Back Navigation */}
      <div className="mt-5 text-center text-sm">
        {staffMode ? (
          <button
            onClick={() => navigate(dashboardPath)}
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            <FiArrowLeft />
            Back to Dashboard
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openLogin({ returnTo: '/' })}
            className="font-medium text-primary hover:underline"
          >
            Back to Login
          </button>
        )}
      </div>
    </div>
  )

  if (staffMode) {
    return (
      <div className="mx-auto w-full max-w-xl py-2">
        {body}
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream-light px-4 py-8">
      <div className="w-full max-w-md">
        {body}
      </div>
    </div>
  )
}

export default ForgotPassword