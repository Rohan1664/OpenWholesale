import { Component } from 'react'

class AppErrorBoundary extends Component {
  state = { hasError: false, error: null }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    console.error('Unhandled React error:', error, info)
  }

  handleReload = () => window.location.reload()

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-light p-6">
        <div className="card max-w-lg w-full p-8 text-center">
          <h1 className="text-2xl font-bold mb-3">Something went wrong</h1>
          <p className="text-secondary mb-6">The page could not be rendered. Check the browser console for the exact error.</p>
          <button onClick={this.handleReload} className="btn-primary">Reload</button>
        </div>
      </div>
    )
  }
}

export default AppErrorBoundary
