import { Link } from 'react-router-dom'
import { useState } from 'react'

const CategoryCard = ({ category }) => {
  const [imageError, setImageError] = useState(false)
  
  // Get image URL
  const imageUrl = category?.image?.url || null
  
  // Get sticker emoji or fallback
  const sticker = category?.sticker || '📦'
  
  // Generate consistent color
  const getCategoryColor = (name) => {
    const colors = [
      'bg-red-100', 'bg-blue-100', 'bg-green-100', 
      'bg-yellow-100', 'bg-purple-100', 'bg-pink-100',
      'bg-indigo-100', 'bg-orange-100', 'bg-cyan-100'
    ]
    const index = name ? name.length % colors.length : 0
    return colors[index]
  }

  // Render fallback content (sticker + colored background)
  const renderFallback = () => (
    <div className={`w-full h-full flex flex-col items-center justify-center ${getCategoryColor(category.name)}`}>
      <span className="text-4xl sm:text-5xl mb-1 transform group-hover:scale-110 transition-transform duration-300">
        {sticker}
      </span>
      <span className="text-xs font-medium text-secondary/60">
        {category.name?.charAt(0) || '?'}
      </span>
    </div>
  )

  // Render image
  const renderImage = () => (
    <img
      src={imageUrl}
      alt={category.name}
      className="h-full w-full object-cover transition-transform group-hover:scale-105"
      loading="lazy"
      onError={() => setImageError(true)}
    />
  )

  return (
    <Link
      to={`/categories?category=${category._id}`}
      className="card group block h-full text-center transition-shadow hover:shadow-medium"
    >
      <div className="aspect-square overflow-hidden bg-cream-light">
        {imageUrl && !imageError ? renderImage() : renderFallback()}
      </div>
      <div className="p-2 sm:p-3">
        <h3 className="line-clamp-2 min-h-8 text-xs font-medium leading-snug text-dark sm:min-h-10 sm:text-sm">
          {category.name}
        </h3>
      </div>
    </Link>
  )
}

export default CategoryCard