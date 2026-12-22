import toast from 'react-hot-toast'

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  )
}

export const showError = (error, fallback) => {
  toast.error(getErrorMessage(error, fallback))
}

export const showSuccess = (message) => {
  toast.success(message)
}
