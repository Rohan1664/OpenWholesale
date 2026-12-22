import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

const SearchBar = ({ initialValue = '', placeholder, className = '' }) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [query, setQuery] = useState(initialValue)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (query.trim()) {
      navigate(`/shop?search=${encodeURIComponent(query.trim())}`)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={`flex ${className}`}>
      <div className="relative flex-1">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder || t('common.search')}
          className="input-field pr-24"
        />
      </div>
      <button type="submit" className="btn-primary rounded-l-none ml-2">
        {t('common.search')}
      </button>
    </form>
  )
}

export default SearchBar