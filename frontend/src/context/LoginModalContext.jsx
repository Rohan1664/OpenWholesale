import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import LoginPopup from '../components/customer/LoginPopup'

const LoginModalContext = createContext(null)

export const LoginModalProvider = ({ children }) => {
  const [state, setState] = useState({ open: false, returnTo: '/' })

  const openLogin = useCallback((options = {}) => {
    const returnTo = typeof options === 'string' ? options : (options.returnTo || window.location.pathname + window.location.search + window.location.hash || '/')
    setState({ open: true, returnTo })
  }, [])

  const closeLogin = useCallback(() => setState((current) => ({ ...current, open: false })), [])

  useEffect(() => {
    const handler = (event) => openLogin({ returnTo: event?.detail?.returnTo || window.location.pathname + window.location.search + window.location.hash })
    window.addEventListener('openwholesale:login-required', handler)
    return () => window.removeEventListener('openwholesale:login-required', handler)
  }, [openLogin])

  const value = useMemo(() => ({ openLogin, closeLogin, isLoginOpen: state.open }), [openLogin, closeLogin, state.open])

  return (
    <LoginModalContext.Provider value={value}>
      {children}
      <LoginPopup isOpen={state.open} returnTo={state.returnTo} onClose={closeLogin} />
    </LoginModalContext.Provider>
  )
}

export const useLoginModal = () => {
  const value = useContext(LoginModalContext)
  if (!value) throw new Error('useLoginModal must be used inside LoginModalProvider')
  return value
}
