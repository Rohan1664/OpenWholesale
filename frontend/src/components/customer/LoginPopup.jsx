import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useForm } from 'react-hook-form'
import { FiMail, FiLock, FiX, FiLogIn, FiEye, FiEyeOff } from 'react-icons/fi'
import { login, reset } from '../../redux/slices/authSlice'
import toast from 'react-hot-toast'

const LoginPopup = ({ isOpen, onClose, returnTo = '/' }) => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)

  const { isLoading, isError, isSuccess, message, user } = useSelector(
    (state) => state.auth
  )

  const {
    register,
    handleSubmit,
    reset: resetForm,
    formState: { errors },
  } = useForm()

  useEffect(() => {
    if (!isOpen) return

    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !isLoading) onClose()
    }

    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [isOpen, isLoading, onClose])

  useEffect(() => {
    if (isError) {
      toast.error(message || 'Login failed. Please check your email and password.')
      dispatch(reset())
    }
  }, [isError, message, dispatch])

  useEffect(() => {
    if (!isOpen || !isSuccess || !user) return

    toast.success('Login successful!')
    dispatch(reset())
    resetForm()
    setShowPassword(false)
    sessionStorage.removeItem('openwholesale_login_return_to')
    onClose()

    const safeReturnTo = returnTo && returnTo !== '/login' ? returnTo : '/'
    if (user.role === 'admin') navigate(safeReturnTo.startsWith('/admin') ? safeReturnTo : '/admin/dashboard', { replace: true })
    else if (user.role === 'delivery') navigate(safeReturnTo.startsWith('/delivery') ? safeReturnTo : '/delivery/dashboard', { replace: true })
    else navigate(safeReturnTo.startsWith('/admin') || safeReturnTo.startsWith('/delivery') ? '/' : safeReturnTo, { replace: true })
  }, [isOpen, isSuccess, user, dispatch, navigate, returnTo, resetForm, onClose])

  const submit = (data) =>
    dispatch(login({
      email: data.email.trim().toLowerCase(),
      password: data.password,
    }))

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-2 backdrop-blur-sm sm:items-center sm:px-4 sm:py-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isLoading) onClose()
      }}
    >
      <div className="relative max-h-[calc(100dvh-1rem)] w-full max-w-md overflow-y-auto rounded-xl bg-white shadow-2xl sm:rounded-2xl">
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white text-gray-600 shadow-md hover:text-black disabled:opacity-50 sm:right-3 sm:top-3 sm:h-9 sm:w-9"
          aria-label="Close login"
        >
          <FiX className="h-5 w-5" />
        </button>

        <div className="p-4 sm:p-8">
          <div className="mb-4 text-center sm:mb-6">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-cream sm:mb-3 sm:h-12 sm:w-12">
              <FiLogIn className="h-6 w-6 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-dark sm:text-2xl">Welcome Back</h2>
            <p className="mt-1 text-sm text-secondary">
              Login to continue from where you were.
            </p>
          </div>

          <form onSubmit={handleSubmit(submit)} className="space-y-3 sm:space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-dark">Email</label>
              <div className="relative">
                <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email"
                  disabled={isLoading}
                  {...register('email', {
                    required: 'Email is required',
                    pattern: {
                      value: /\S+@\S+\.\S+/,
                      message: 'Enter a valid email address',
                    },
                  })}
                  className="input-field pl-10"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-dark">Password</label>

              <div className="relative">
                <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  disabled={isLoading}
                  {...register('password', {
                    required: 'Password is required',
                  })}
                  className="input-field pl-10 pr-10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  disabled={isLoading}
                  className="absolute eye-toggle-btn right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-dark disabled:opacity-50"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <FiEyeOff className="h-5 w-5" />
                  ) : (
                    <FiEye className="h-5 w-5" />
                  )}
                </button>
              </div>

              {errors.password && (
                <p className="mt-1 text-xs text-red-500">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                onClick={onClose}
                className="text-sm font-medium text-primary hover:text-primary-dark"
              >
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary flex w-full items-center justify-center"
            >
              {isLoading ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-secondary">
            Don't have an account?{' '}
            <Link
              to="/register"
              onClick={onClose}
              className="font-medium text-primary"
            >
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginPopup