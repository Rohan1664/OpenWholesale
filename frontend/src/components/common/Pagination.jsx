import { FiChevronLeft, FiChevronRight } from 'react-icons/fi'

const Pagination = ({ page, pages, onPageChange }) => {
  if (pages <= 1) return null

  const getPageNumbers = () => {
    const pageNumbers = []
    const maxVisible = 5
    let start = Math.max(1, page - Math.floor(maxVisible / 2))
    let end = Math.min(pages, start + maxVisible - 1)

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1)
    }

    for (let i = start; i <= end; i++) {
      pageNumbers.push(i)
    }

    return pageNumbers
  }

  return (
    <div className="flex items-center justify-center space-x-2">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        className="p-2 border border-border rounded-lg hover:bg-cream disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <FiChevronLeft className="w-5 h-5" />
      </button>

      {getPageNumbers().map(pageNumber => (
        <button
          key={pageNumber}
          onClick={() => onPageChange(pageNumber)}
          className={`w-10 h-10 rounded-lg text-sm font-medium ${
            pageNumber === page
              ? 'bg-primary text-white'
              : 'border border-border hover:bg-cream'
          }`}
        >
          {pageNumber}
        </button>
      ))}

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page === pages}
        className="p-2 border border-border rounded-lg hover:bg-cream disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <FiChevronRight className="w-5 h-5" />
      </button>
    </div>
  )
}

export default Pagination