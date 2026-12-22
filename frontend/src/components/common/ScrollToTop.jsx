// frontend/src/components/common/ScrollToTop.jsx
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const ScrollToTop = () => {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'smooth' // Use 'smooth' for animated scrolling, or 'auto' for instant
    })
  }, [pathname])

  return null
}

export default ScrollToTop