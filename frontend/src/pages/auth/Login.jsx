import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
} from 'react-icons/fi'
import { login, reset } from '../../redux/slices/authSlice'
import toast from 'react-hot-toast'
import logo from '../../assets/icons/icon.png'

const Login = () => {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const navigate = useNavigate()

  // Password visibility state
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm()

  const {
    isLoading,
    isError,
    isSuccess,
    message,
    user,
  } = useSelector((state) => state.auth)

  useEffect(() => {
    if (isError) {
      toast.error(message)
      dispatch(reset())
    }

    if (isSuccess && user) {
      toast.success('Login successful!')

      // Navigate based on role
      if (user.role === 'admin') {
        navigate('/admin/dashboard', { replace: true })
      } else if (user.role === 'delivery') {
        navigate('/delivery/dashboard', { replace: true })
      } else {
        navigate('/', { replace: true })
      }

      dispatch(reset())
    }
  }, [
    isError,
    isSuccess,
    user,
    message,
    navigate,
    dispatch,
  ])

  const onSubmit = (data) => {
    if (isLoading) return

    dispatch(
      login({
        email: data.email.trim().toLowerCase(),
        password: data.password,
      })
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-cream-light px-4">
      <div className="w-full max-w-md">
        <div className="card p-8">

          {/* Logo & Header */}
          <div className="text-center mb-8">

            <div className="mx-auto flex h-14 w-36 shrink-0 items-center justify-center">
              <img
                src={logo}
                alt="OpenWholesale Logo"
                className="h-full w-full object-contain"
              />
            </div>

            <h1 className="text-2xl font-bold text-dark">
              OpenWholesale
            </h1>

            <p className="mt-1 text-secondary">
              TRUST . QUALITY . SERVICE
            </p>
          </div>

          {/* Login Form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4"
          >

            {/* Email */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Email
              </label>

              <div className="relative">
                <FiMail
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  size={18}
                />

                <input
                  type="email"
                  {...register('email', {
                    required: 'Email is required',
                  })}
                  className="input-field pl-10"
                  placeholder="Enter your email"
                  autoComplete="email"
                />
              </div>

              {errors.email && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Password
              </label>

              <div className="relative">

                {/* Lock Icon */}
                <FiLock
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  size={18}
                />

                {/* Password Input */}
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password', {
                    required: 'Password is required',
                  })}
                  className="input-field pl-10 pr-10"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />

                {/* Show / Hide Button */}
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

              {errors.password && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Forgot Password */}
            <div className="text-right mt-2">
              <Link
                to="/forgot-password"
                className="text-sm text-primary hover:text-primary-dark font-medium"
              >
                Forgot Password?
              </Link>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading
                ? t('common.loading')
                : t('nav.login')}
            </button>
          </form>

          {/* Register */}
          <p className="text-center mt-6 text-sm text-secondary">
            Don't have an account?{' '}

            <Link
              to="/register"
              className="text-primary hover:text-primary-dark font-medium"
            >
              {t('nav.register')}
            </Link>
          </p>

        </div>
      </div>
    </div>
  )
}

export default Login