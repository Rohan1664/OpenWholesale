import { useMemo, useRef, useState, useEffect } from 'react'
import { FiFileText, FiUploadCloud, FiX } from 'react-icons/fi'

const DocumentDropzone = ({
  label = 'Document',
  files = [],
  onFilesChange,
  multiple = false,
  maxFiles = 1,
  existing = [],
  hint = 'Drop PDF or image here, or click to browse',
}) => {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const previews = useMemo(() => files.map((file) => ({
    file,
    url: file.type?.startsWith('image/') ? URL.createObjectURL(file) : '',
  })), [files])

  useEffect(() => () => previews.forEach((item) => item.url && URL.revokeObjectURL(item.url)), [previews])

  const choose = (incoming) => {
    const accepted = Array.from(incoming || []).filter((file) => file.type?.startsWith('image/') || file.type === 'application/pdf')
    if (!accepted.length) return
    onFilesChange?.(multiple ? accepted.slice(0, maxFiles) : accepted.slice(0, 1))
  }

  const remove = (index) => onFilesChange?.(files.filter((_, i) => i !== index))

  return (
    <div>
      {label && <span className="mb-1.5 block text-sm font-medium">{label}</span>}
      <div
        onDragEnter={(event) => { event.preventDefault(); setDragging(true) }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => { event.preventDefault(); if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false) }}
        onDrop={(event) => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files) }}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-4 transition-colors ${dragging ? 'border-primary bg-primary/5' : 'border-border bg-cream-light hover:border-primary/60'}`}
      >
        <input ref={inputRef} type="file" accept="image/*,application/pdf" multiple={multiple} className="hidden" onChange={(event) => { choose(event.target.files); event.target.value = '' }} />
        <div className="flex items-center justify-center gap-3 text-center text-secondary">
          <FiUploadCloud className="h-6 w-6 text-primary" />
          <div><p className="text-sm font-semibold text-dark-text">{hint}</p><p className="text-xs">PDF, JPG, PNG, WEBP · up to {multiple ? maxFiles : 1} file{multiple ? 's' : ''}</p></div>
        </div>
      </div>

      {(previews.length > 0 || existing.length > 0) && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {previews.map((item, index) => (
            <div key={`${item.file.name}-${index}`} className="flex items-center gap-3 rounded-lg border border-border bg-white p-2">
              {item.url ? <img src={item.url} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cream text-primary"><FiFileText /></div>}
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.file.name}</p><p className="text-xs text-secondary">{item.file.type === 'application/pdf' ? 'PDF document' : 'Image'}</p></div>
              <button type="button" onClick={(event) => { event.stopPropagation(); remove(index) }} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><FiX /></button>
            </div>
          ))}
          {existing.map((document) => (
            <a key={document._id || document.url} href={document.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg border border-border bg-white p-2 hover:border-primary/40">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cream text-primary"><FiFileText /></div>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{document.name || document.originalName || 'Document'}</p><p className="text-xs text-secondary">{document.mimeType === 'application/pdf' ? 'PDF document' : 'Uploaded file'}</p></div>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

export default DocumentDropzone
