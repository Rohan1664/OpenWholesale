import { FiRefreshCw } from 'react-icons/fi'

const ReloadButton = ({ onClick, loading = false, label = 'Reload', className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={loading}
    className={`btn-outline inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    title="Refresh data from server"
  >
    <FiRefreshCw className={loading ? 'animate-spin' : ''} />
    {label}
  </button>
)

export default ReloadButton
