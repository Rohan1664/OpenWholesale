import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import AppRoutes from './routes/AppRoutes'
import { getMe } from './redux/slices/authSlice'
import GlobalLanguageBridge from './components/common/GlobalLanguageBridge'
import { LoginModalProvider } from './context/LoginModalContext'

function App() {
  const dispatch = useDispatch()

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (token) {
      dispatch(getMe())
    }
  }, [dispatch])

  return <LoginModalProvider>
    <GlobalLanguageBridge />
    <AppRoutes />
  </LoginModalProvider>
}

export default App