import { useSelector } from 'react-redux'

export const useAuth = () => {
  const { user, token, isLoading } = useSelector((state) => state.auth)

  return {
    user,
    token,
    isLoading,
    isAuthenticated: !!token,
    isAdmin: user?.role === 'admin',
    isDelivery: user?.role === 'delivery',
    isCustomer: user?.role === 'customer',
  }
}