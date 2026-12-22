import { useEffect, useMemo, useRef, useState } from 'react'
import { FiImage, FiUploadCloud, FiX } from 'react-icons/fi'

const ImageDropzone = ({
  files = [],
  onFilesChange,
  multiple = false,
  maxFiles = 1,
  label = 'Image',
  hint = 'Drop image here or click to browse',
  existingUrl = '',
  compact = false,
}) => {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const previews = useMemo(() => files.map((file) => ({ file, url: URL.createObjectURL(file) })), [files])
  useEffect(() => () => previews.forEach((item) => URL.revokeObjectURL(item.url)), [previews])

  const choose = (incoming) => {
    const images = Array.from(incoming || []).filter((file) => file.type?.startsWith('image/'))
    if (!images.length) return
    onFilesChange?.(multiple ? images.slice(0, maxFiles) : images.slice(0, 1))
  }

  const remove = (index) => onFilesChange?.(files.filter((_, i) => i !== index))

  return (
    <div>
      {label && <span className="mb-1.5 block text-sm font-medium">{label}</span>}
      <div
        onDragEnter={(e) => { e.preventDefault(); setDragging(true) }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => { e.preventDefault(); if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false) }}
        onDrop={(e) => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files) }}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed transition-colors ${dragging ? 'border-primary bg-primary/5' : 'border-border bg-cream-light hover:border-primary/60'} ${compact ? 'p-3' : 'p-5'}`}
      >
        <input ref={inputRef} type="file" accept="image/*" multiple={multiple} className="hidden" onChange={(e) => { choose(e.target.files); e.target.value = '' }} />
        <div className="flex items-center justify-center gap-3 text-center text-secondary">
          <FiUploadCloud className="h-6 w-6 text-primary" />
          <div><p className="text-sm font-semibold text-dark-text">{hint}</p><p className="text-xs">JPG, PNG, WEBP · up to {multiple ? maxFiles : 1} image{multiple ? 's' : ''}</p></div>
        </div>
      </div>

      {(previews.length > 0 || (existingUrl && files.length === 0)) && (
        <div className="mt-3 flex flex-wrap gap-3">
          {previews.map((item, index) => (
            <div key={`${item.file.name}-${item.file.lastModified}-${index}`} className="group relative h-20 w-24 overflow-hidden rounded-xl border border-border bg-white">
              <img src={item.url} alt="Selected" className="h-full w-full object-cover" />
              <button type="button" onClick={(e) => { e.stopPropagation(); remove(index) }} className="absolute right-1 top-1 rounded-full bg-black/65 p-1 text-white opacity-90"><FiX /></button>
            </div>
          ))}
          {existingUrl && files.length === 0 && <div className="relative h-20 w-24 overflow-hidden rounded-xl border border-border bg-white"><img src={existingUrl} alt="Current" className="h-full w-full object-cover" /><span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-[9px] text-white">CURRENT</span></div>}
        </div>
      )}
      {!previews.length && !existingUrl && compact && <FiImage className="mt-2 text-secondary" />}
    </div>
  )
}

export default ImageDropzone
