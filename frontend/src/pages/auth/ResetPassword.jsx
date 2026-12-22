import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import {
  FiLock,
  FiEye,
  FiEyeOff,
} from 'react-icons/fi'
import authService from '../../services/authService'
import toast from 'react-hot-toast'
import logo from '../../assets/icons/icon.png'
import { useLoginModal } from '../../context/LoginModalContext'

const ResetPassword = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { token } = useParams()
  const { openLogin } = useLoginModal()

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm()

  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const onSubmit = async (data) => {
    if (isLoading) return

    setIsLoading(true)

    try {
      await authService.resetPassword(token, data.password)

      toast.success('Password reset successful')

      navigate('/', { replace: true })
      openLogin({ returnTo: '/' })
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        'Something went wrong'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream-light px-4">
      <div className="w-full max-w-md">
        <div className="card p-8">

          {/* Header */}
          <div className="text-center mb-8">
            <div className="mx-auto flex h-14 w-36 shrink-0 items-center justify-center">
              <img
                src={logo}
                alt="OpenWholesale Logo"
                className="h-full w-full object-contain"
              />
            </div>

            <h1 className="text-2xl font-bold text-dark">
              Reset Password
            </h1>

            <p className="text-secondary mt-1">
              Enter your new password
            </p>
          </div>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4"
          >

            {/* New Password */}
            <div>
              <label className="block text-sm font-medium mb-1">
                New Password
              </label>

              <div className="relative">
                <FiLock
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  size={18}
                />

                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password', {
                    required: 'Password is required',
                    minLength: {
                      value: 6,
                      message:
                        'Password must be at least 6 characters',
                    },
                  })}
                  className="input-field pl-10 pr-10"
                  placeholder="Enter new password"
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((prev) => !prev)
                  }
                  className="absolute eye-toggle-btn right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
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

              {errors.password && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Confirm Password
              </label>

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
                  {...register('confirmPassword', {
                    required: 'Please confirm password',
                    validate: (value) =>
                      value === watch('password') ||
                      'Passwords do not match',
                  })}
                  className="input-field pl-10 pr-10"
                  placeholder="Confirm new password"
                  autoComplete="new-password"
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

              {errors.confirmPassword && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading
                ? t('common.loading')
                : 'Reset Password'}
            </button>
          </form>

          {/* Back to Login */}
          <p className="text-center mt-6 text-sm text-secondary">
            <button
              type="button"
              onClick={() => openLogin({ returnTo: '/' })}
              className="text-primary hover:text-primary-dark font-medium"
            >
              Back to Login
            </button>
          </p>

        </div>
      </div>
    </div>
  )
}

export default ResetPassword