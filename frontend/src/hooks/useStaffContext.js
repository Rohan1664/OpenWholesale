import { useSelector } from 'react-redux'

const useStaffContext = () => {
  const user = useSelector((state) => state.auth.user)
  const isPartner = user?.role === 'delivery'
  return { user, isPartner, basePath: isPartner ? '/delivery' : '/admin' }
}

export default useStaffContext
