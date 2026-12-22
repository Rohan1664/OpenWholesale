import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useForm } from 'react-hook-form'
import {
  FiBriefcase,
  FiLock,
  FiMail,
  FiPhone,
  FiUser,
  FiUsers,
  FiEye,
  FiEyeOff,
} from 'react-icons/fi'
import {
  register as registerUser,
  reset,
} from '../../redux/slices/authSlice'
import toast from 'react-hot-toast'
import logo from '../../assets/icons/icon.png'
import { useLoginModal } from '../../context/LoginModalContext'

const Register = () => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { openLogin } = useLoginModal()

  // Password visibility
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
      toast.success('Registration successful')
      navigate('/')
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

    dispatch(registerUser(data))
  }

  return (
    <div className="min-h-screen bg-cream-light px-4 py-8">
      <div className="mx-auto w-full max-w-2xl">
        <div className="card p-6 sm:p-8">

          {/* Header */}
          <div className="mb-7 text-center">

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

            <h1 className="mt-4 text-2xl font-bold">
              Register Your Shop
            </h1>

            <p className="mt-1 text-sm text-secondary">
              Create your OpenWholesale customer account
            </p>
          </div>

          {/* Registration Form */}
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >

            {/* Shop Name */}
            <Field
              icon={FiBriefcase}
              label="Shop Name"
              error={errors.shopName?.message}
            >
              <input
                className="input-field pl-10"
                placeholder="Enter shop name"
                {...register('shopName', {
                  required: 'Shop name is required',
                })}
              />
            </Field>

            {/* Owner Name */}
            <Field
              icon={FiUser}
              label="Owner Name"
              error={errors.ownerName?.message}
            >
              <input
                className="input-field pl-10"
                placeholder="Enter owner name"
                {...register('ownerName', {
                  required: 'Owner name is required',
                })}
              />
            </Field>

            {/* Mobile Number */}
            <Field
              icon={FiPhone}
              label="Mobile Number"
              error={errors.phone?.message}
            >
              <input
                type="tel"
                className="input-field pl-10"
                inputMode="tel"
                placeholder="10-digit mobile number"
                {...register('phone', {
                  required: 'Mobile number is required',
                  minLength: {
                    value: 10,
                    message: 'Enter a valid mobile number',
                  },
                  maxLength: {
                    value: 10,
                    message: 'Enter a valid mobile number',
                  },
                  pattern: {
                    value: /^[0-9]{10}$/,
                    message:
                      'Enter a valid 10-digit mobile number',
                  },
                })}
              />
            </Field>

            {/* Email */}
            <Field
              icon={FiMail}
              label="Email"
              error={errors.email?.message}
            >
              <input
                type="email"
                className="input-field pl-10"
                placeholder="shop@example.com"
                autoComplete="email"
                {...register('email', {
                  required: 'Email is required',
                })}
              />
            </Field>

            {/* Contact Person */}
            <Field
              icon={FiUsers}
              label="Contact Person"
              error={errors.contactPerson?.message}
            >
              <input
                className="input-field pl-10"
                placeholder="Primary contact person"
                {...register('contactPerson', {
                  required: 'Contact person is required',
                })}
              />
            </Field>

            {/* Password */}
            <Field
              icon={FiLock}
              label="Password"
              error={errors.password?.message}
            >
              <div className="relative">

                {/* Password Input */}
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-field pl-10 pr-10"
                  placeholder="Minimum 6 characters"
                  autoComplete="new-password"
                  {...register('password', {
                    required: 'Password is required',
                    minLength: {
                      value: 6,
                      message: 'Minimum 6 characters',
                    },
                  })}
                />

                {/* Show / Hide Password */}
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
            </Field>

            {/* Notice & Submit */}
            <div className="sm:col-span-2">

              <p className="mb-4 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-orange-800">
                Delivery availability depends on the configured service area. Shop latitude/longitude will be
                registered by admin in the customer profile.
              </p>

              <button
                type="submit"
                disabled={isLoading}
                className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading
                  ? 'Creating account...'
                  : 'Register Shop'}
              </button>
            </div>
          </form>

          {/* Login Link */}
          <p className="mt-6 text-center text-sm text-secondary">
            Already registered?{' '}

            <button
              type="button"
              onClick={() => openLogin({ returnTo: '/' })}
              className="font-semibold text-primary hover:text-primary-dark"
            >
              Login
            </button>
          </p>

        </div>
      </div>
    </div>
  )
}

/* Reusable Form Field */
const Field = ({
  icon: Icon,
  label,
  error,
  children,
}) => (
  <label className="block">

    <span className="mb-1 block text-sm font-medium">
      {label}
    </span>

    <div className="relative">
      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
      {children}
    </div>

    {error && (
      <span className="mt-1 block text-xs text-red-600">
        {error}
      </span>
    )}

  </label>
)

export default Register